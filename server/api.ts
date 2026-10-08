import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import multer from 'multer';
import {
  getSupabase,
  getSnapshot,
  getDelta,
  getResourceItem,
  listResourceItems,
  insertResourceItem,
  patchResourceItem,
  softDeleteResourceItem,
  checkSupabaseHealth,
  formatRow,
  bootstrapAdminIfNeeded,
} from './supabase.ts';
import { runFullSeed } from './seed.ts';
import {
  requireAuth,
  requireRole,
  generateToken,
  verifyPassword,
  sanitizeStaff,
  hashPassword,
} from './auth.ts';
import { broadcastSSE } from './events.ts';

export const apiRouter = Router();

// Middleware: ensure Supabase is configured and healthy
async function requireDb(req: Request, res: Response, next: NextFunction) {
  const health = await checkSupabaseHealth();
  if (!health.ok) {
    return res.status(503).json({
      error: 'Database connection problem, retrying...',
      code: 'DB_UNAVAILABLE',
      details: health.error,
    });
  }
  next();
}

apiRouter.use(requireDb);

// ==============================================================================
// 1. FILE UPLOAD ENDPOINT (POST /api/uploads)
// ==============================================================================
// Accepts multipart image files, compresses to Supabase Storage bucket 'pos-images'
// Max 2 MB, strictly jpeg/png/webp, authorized roles only

const uploadStorage = multer.memoryStorage();
const uploadMulter = multer({
  storage: uploadStorage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB limit
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
    }
  },
});

apiRouter.post(
  '/uploads',
  requireAuth,
  requireRole(['admin', 'cashier', 'kitchen']),
  uploadMulter.single('file'),
  async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'No image file uploaded', code: 'NO_FILE' });
      }

      const client = getSupabase();
      const ext = req.file.mimetype === 'image/png' ? 'png' : req.file.mimetype === 'image/webp' ? 'webp' : 'jpg';
      const filename = `img-${Date.now()}-${Math.random().toString(36).substr(2, 6)}.${ext}`;

      const { data, error } = await client.storage
        .from('pos-images')
        .upload(filename, req.file.buffer, {
          contentType: req.file.mimetype,
          cacheControl: '31536000',
          upsert: false,
        });

      if (error) {
        return res.status(500).json({ error: `Storage upload failed: ${error.message}`, code: 'STORAGE_ERROR' });
      }

      const { data: publicUrlData } = client.storage.from('pos-images').getPublicUrl(data.path);
      return res.status(201).json({
        success: true,
        url: publicUrlData.publicUrl,
        path: data.path,
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message || 'Image upload failed' });
    }
  }
);

// ==============================================================================
// 2. AUTHENTICATION & LOGIN
// ==============================================================================

const loginSchema = z.object({
  employeeId: z.string().min(1, 'Employee ID is required'),
  password: z.string().optional().default(''),
});

apiRouter.post('/auth/login', async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message, code: 'VALIDATION_ERROR' });
  }

  const { employeeId, password } = parsed.data;
  const client = getSupabase();

  const envAdminId = (process.env.BOOTSTRAP_ADMIN_ID || 'EMP-101').trim();
  const envAdminPassword = (process.env.BOOTSTRAP_ADMIN_PASSWORD || 'admin123').trim();
  const isEnvAdminMatch = employeeId.trim().toUpperCase() === envAdminId.toUpperCase();

  // Find staff by employeeId in data JSONB
  let { data: rows, error } = await client
    .from('staff')
    .select('id, version, updated_at, deleted_at, data')
    .is('deleted_at', null);

  if (error) {
    return res.status(503).json({ error: 'Failed to query staff database', code: 'DB_UNAVAILABLE' });
  }

  let staffRow = rows?.find((r) => r.data?.employeeId?.toUpperCase() === employeeId.trim().toUpperCase());

  // If this is the bootstrap admin and the record doesn't exist in DB yet:
  if (!staffRow && isEnvAdminMatch && (password === envAdminPassword || !envAdminPassword)) {
    await bootstrapAdminIfNeeded();
    const { data: refetched } = await client
      .from('staff')
      .select('id, version, updated_at, deleted_at, data')
      .is('deleted_at', null);
    staffRow = refetched?.find((r) => r.data?.employeeId?.toUpperCase() === employeeId.trim().toUpperCase());
  }

  if (!staffRow) {
    return res.status(401).json({ error: 'Invalid Employee ID or password', code: 'INVALID_CREDENTIALS' });
  }

  const staffData = staffRow.data || {};
  const storedPassword = staffData.password || '';

  // Verify password:
  // 1. Stored bcrypt / plain text check
  // 2. OR match with BOOTSTRAP_ADMIN_PASSWORD for admin
  const isBcryptOrPlainValid = await verifyPassword(password, storedPassword);
  const isEnvAdminValid = isEnvAdminMatch && Boolean(envAdminPassword) && password === envAdminPassword;
  const valid = isBcryptOrPlainValid || isEnvAdminValid;

  if (!valid && storedPassword !== '') {
    return res.status(401).json({ error: 'Invalid Employee ID or password', code: 'INVALID_CREDENTIALS' });
  }

  // If authenticated via envAdminPassword but storedPassword didn't match, update DB hash
  if (isEnvAdminValid && !isBcryptOrPlainValid) {
    try {
      const newHash = await hashPassword(password);
      await patchResourceItem('staff', staffRow.id, staffRow.version, { password: newHash });
    } catch (err) {
      console.warn('[Login] Could not upgrade admin password hash:', err);
    }
  }

  // Check authorization
  if (staffData.role !== 'admin' && staffData.authorized === false) {
    return res.status(403).json({
      error: 'Your account has been deauthorized by the Admin. Please contact the manager.',
      code: 'ACCOUNT_DEAUTHORIZED',
    });
  }

  // Update last login timestamp
  const now = new Date().toISOString();
  await patchResourceItem('staff', staffRow.id, staffRow.version, { lastLoginAt: now });

  const authUser = {
    id: staffRow.id,
    name: staffData.name,
    role: staffData.role,
    employeeId: staffData.employeeId,
  };

  const token = generateToken(authUser);
  const sanitized = sanitizeStaff({
    ...staffData,
    id: staffRow.id,
    version: (staffRow.version || 1) + 1,
    lastLoginAt: now,
  });

  return res.json({
    success: true,
    user: sanitized,
    token,
  });
});

// ==============================================================================
// 3. READ-ONLY SNAPSHOT & DELTA SYNC
// ==============================================================================

apiRouter.get('/sync', requireAuth, async (req: Request, res: Response) => {
  try {
    const { snapshot, serverTime } = await getSnapshot();

    // Sanitize staff passwords from snapshot
    if (Array.isArray(snapshot.staff)) {
      snapshot.staff = snapshot.staff.map(sanitizeStaff);
    }

    res.json({
      success: true,
      serverTime,
      ...snapshot,
    });
  } catch (err: any) {
    res.status(503).json({ error: err.message, code: 'DB_UNAVAILABLE' });
  }
});

apiRouter.get('/delta', requireAuth, async (req: Request, res: Response) => {
  const since = typeof req.query.since === 'string' ? req.query.since : new Date(0).toISOString();
  try {
    const { delta, serverTime } = await getDelta(since);

    if (Array.isArray(delta.staff)) {
      delta.staff = delta.staff.map(sanitizeStaff);
    }

    res.json({
      success: true,
      serverTime,
      delta,
    });
  } catch (err: any) {
    res.status(503).json({ error: err.message, code: 'DB_UNAVAILABLE' });
  }
});

// ==============================================================================
// 4. GENERIC CRUDS WITH CONCURRENCY (VERSION 409) AND ROLE CHECKS
// ==============================================================================

function registerGenericCrud(
  resource: string,
  allowedRolesForWrite: Array<'admin' | 'cashier' | 'kitchen' | 'waiter'>,
  extraColumnsExtractor?: (data: any) => Record<string, any>
) {
  // GET all items for resource
  apiRouter.get(`/${resource}`, requireAuth, async (req: Request, res: Response) => {
    try {
      const items = await listResourceItems(resource);
      const sanitized = resource === 'staff' ? items.map(sanitizeStaff) : items;
      return res.json(sanitized);
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // GET single item
  apiRouter.get(`/${resource}/:id`, requireAuth, async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const item = await getResourceItem(resource, id);
      if (!item) {
        return res.status(404).json({ error: `${resource}/${id} not found`, code: 'NOT_FOUND' });
      }
      return res.json(resource === 'staff' ? sanitizeStaff(item) : item);
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // POST create item
  apiRouter.post(
    `/${resource}`,
    requireAuth,
    requireRole(allowedRolesForWrite),
    async (req: Request, res: Response) => {
      try {
        const item = req.body;
        const id = item.id || `${resource.slice(0, 3)}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;

        // If creating staff, hash password
        if (resource === 'staff' && item.password) {
          item.password = await hashPassword(item.password);
        }

        // If creating bill, ensure data.createdAt is an ISO string
        if (resource === 'bills') {
          if (!item.createdAt) {
            const match = typeof id === 'string' ? id.match(/^bill-(\d{10,13})/) : null;
            item.createdAt = match ? new Date(parseInt(match[1], 10)).toISOString() : new Date().toISOString();
          }
          if (item.status === 'Paid' && !item.paidAt) {
            item.paidAt = new Date().toISOString();
          }
        }

        const extraCols = extraColumnsExtractor ? extraColumnsExtractor(item) : {};
        const created = await insertResourceItem(resource, id, item, extraCols);

        broadcastSSE({
          resource,
          id,
          action: 'upsert',
          version: created.version,
          row: resource === 'staff' ? sanitizeStaff(created) : created,
        });

        return res.status(201).json(resource === 'staff' ? sanitizeStaff(created) : created);
      } catch (err: any) {
        return res.status(500).json({ error: err.message });
      }
    }
  );

  // PATCH update item with version conflict detection (409)
  apiRouter.patch(
    `/${resource}/:id`,
    requireAuth,
    requireRole(allowedRolesForWrite),
    async (req: Request, res: Response) => {
      try {
        const id = req.params.id;
        const { version, ...patchData } = req.body;

        if (typeof version !== 'number') {
          return res.status(400).json({
            error: 'Missing required "version" number in patch body',
            code: 'VERSION_REQUIRED',
          });
        }

        // If patching staff password, hash it
        if (resource === 'staff' && patchData.password) {
          patchData.password = await hashPassword(patchData.password);
        }

        // If settling bill, ensure data.paidAt is set
        if (resource === 'bills') {
          if (patchData.status === 'Paid' && !patchData.paidAt) {
            patchData.paidAt = new Date().toISOString();
          }
        }

        const extraCols = extraColumnsExtractor ? extraColumnsExtractor(patchData) : {};
        const result = await patchResourceItem(resource, id, version, patchData, extraCols);

        if (result.notFound) {
          return res.status(404).json({ error: 'Item not found or already deleted', code: 'NOT_FOUND' });
        }

        if (result.conflict) {
          return res.status(409).json({
            error: 'Conflict: item was modified by another user or session',
            code: 'VERSION_CONFLICT',
            current: resource === 'staff' ? sanitizeStaff(result.currentRow) : result.currentRow,
          });
        }

        const updated = result.updatedRow;
        broadcastSSE({
          resource,
          id,
          action: 'upsert',
          version: updated.version,
          row: resource === 'staff' ? sanitizeStaff(updated) : updated,
        });

        return res.json(resource === 'staff' ? sanitizeStaff(updated) : updated);
      } catch (err: any) {
        return res.status(500).json({ error: err.message });
      }
    }
  );

  // DELETE soft-delete item
  apiRouter.delete(
    `/${resource}/:id`,
    requireAuth,
    requireRole(allowedRolesForWrite),
    async (req: Request, res: Response) => {
      try {
        const id = req.params.id;
        const versionParam = req.query.version ? Number(req.query.version) : undefined;

        const result = await softDeleteResourceItem(resource, id, versionParam);
        if (result.notFound) {
          return res.status(404).json({ error: 'Item not found', code: 'NOT_FOUND' });
        }
        if (result.conflict) {
          return res.status(409).json({
            error: 'Conflict: item version mismatch on delete',
            code: 'VERSION_CONFLICT',
            current: result.currentRow,
          });
        }

        const deleted = result.updatedRow;
        broadcastSSE({
          resource,
          id,
          action: 'delete',
          version: deleted.version,
          row: { id, version: deleted.version, deletedAt: deleted.deleted_at },
        });

        return res.json({ success: true, id, version: deleted.version });
      } catch (err: any) {
        return res.status(500).json({ error: err.message });
      }
    }
  );
}

// Register CRUDs with role permissions
registerGenericCrud('tables', ['waiter', 'cashier', 'admin']);
registerGenericCrud('menu', ['admin']);
registerGenericCrud('stock', ['admin', 'kitchen', 'cashier']);
registerGenericCrud('staff', ['admin']);
registerGenericCrud('expenses', ['admin', 'cashier']);
registerGenericCrud('restockRecords', ['admin', 'kitchen', 'cashier']);
registerGenericCrud('consumptions', ['kitchen', 'admin', 'waiter']);
registerGenericCrud('activities', ['waiter', 'kitchen', 'cashier', 'admin']);
registerGenericCrud('cancellations', ['cashier', 'admin', 'waiter']);

function cleanExtraCols(obj: Record<string, any>): Record<string, any> {
  const clean: Record<string, any> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null) {
      clean[k] = v;
    }
  }
  return clean;
}

// Orders CRUD
registerGenericCrud('orders', ['waiter', 'kitchen', 'cashier', 'admin'], (item) => {
  const totalVal = item.total ?? item.totalAmount;
  return cleanExtraCols({
    order_number: item.orderNumber !== undefined ? String(item.orderNumber) : undefined,
    table_id: item.tableId,
    status: item.status,
    total_amount: typeof totalVal === 'number' ? totalVal : undefined,
    created_at: item.createdAt,
  });
});

// Bills CRUD
registerGenericCrud('bills', ['cashier', 'admin', 'waiter'], (item) => {
  const totalVal = item.total ?? item.totalAmount;
  let createdAtVal = item.createdAt;
  if (!createdAtVal && typeof item.id === 'string') {
    const match = item.id.match(/^bill-(\d{10,13})/);
    if (match) {
      createdAtVal = new Date(parseInt(match[1], 10)).toISOString();
    }
  }
  return cleanExtraCols({
    bill_number: item.billNumber,
    table_id: item.tableId,
    status: item.status,
    subtotal: typeof item.subtotal === 'number' ? item.subtotal : undefined,
    tax_amount: typeof item.taxAmount === 'number' ? item.taxAmount : 0,
    discount_amount: typeof item.discountAmount === 'number' ? item.discountAmount : undefined,
    total_amount: typeof totalVal === 'number' ? totalVal : undefined,
    created_at: createdAtVal || item.paidAt,
  });
});

// Payments CRUD
registerGenericCrud('payments', ['cashier', 'admin', 'waiter'], (item) => {
  return cleanExtraCols({
    bill_id: item.billId,
    payment_mode: item.paymentMode || item.mode,
    amount: typeof item.amount === 'number' ? item.amount : undefined,
    created_at: item.timestamp || item.createdAt,
  });
});

// Settings PATCH endpoint
apiRouter.patch('/settings/main', requireAuth, requireRole(['admin']), async (req: Request, res: Response) => {
  try {
    const { version, ...patchData } = req.body;
    // Always enforce zero tax in settings
    patchData.taxEnabled = false;
    patchData.taxPercent = 0;

    const result = await patchResourceItem('settings', 'main', version ?? 1, patchData);
    if (result.conflict) {
      return res.status(409).json({
        error: 'Settings modified concurrently',
        code: 'VERSION_CONFLICT',
        current: result.currentRow,
      });
    }
    const updated = result.updatedRow;
    broadcastSSE({
      resource: 'settings',
      id: 'main',
      action: 'upsert',
      version: updated.version,
      row: updated,
    });
    return res.json(updated);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// ==============================================================================
// 5. BUSINESS LOGIC: SERVER-SIDE BILL CALCULATION & ORDER STATUS TRANSITION
// ==============================================================================

// Bill calculation endpoint (Tax is strictly 0%)
apiRouter.post('/bills/calculate', requireAuth, (req: Request, res: Response) => {
  const { items = [], discount = { type: 'none', value: 0 } } = req.body;

  const subtotal = items.reduce((sum: number, it: any) => sum + (Number(it.price) || 0) * (Number(it.quantity) || 1), 0);
  let discountAmount = 0;

  if (discount.type === 'percentage') {
    discountAmount = Math.round((subtotal * (Number(discount.value) || 0)) / 100);
  } else if (discount.type === 'flat') {
    discountAmount = Math.min(subtotal, Math.round(Number(discount.value) || 0));
  }

  const taxAmount = 0; // Strictly zero tax
  const total = Math.max(0, subtotal - discountAmount + taxAmount);

  res.json({
    subtotal,
    taxPercent: 0,
    taxAmount: 0,
    discountAmount,
    total,
  });
});

// Idempotent Order Status Transition + Recipe Stock Deduction
apiRouter.post(
  '/orders/:id/transition',
  requireAuth,
  requireRole(['waiter', 'kitchen', 'cashier', 'admin']),
  async (req: Request, res: Response) => {
    try {
      const id = req.params.id;
      const { status, version } = req.body;

      if (!status) {
        return res.status(400).json({ error: 'Target status required', code: 'STATUS_REQUIRED' });
      }

      const allowedTransitions: Record<string, string[]> = {
        Pending: ['Preparing', 'Ready', 'Delivered', 'Cancelled'],
        Preparing: ['Ready', 'Delivered', 'Cancelled'],
        Ready: ['Delivered', 'Cancelled'],
        Delivered: ['Cancelled'],
        Cancelled: [],
      };

      const order = await getResourceItem('orders', id);
      if (!order) {
        return res.status(404).json({ error: 'Order not found', code: 'NOT_FOUND' });
      }

      const currentStatus = order.status;
      if (currentStatus === status) {
        // Idempotent: already at requested status
        return res.json(order);
      }

      const validNext = allowedTransitions[currentStatus] || [];
      if (!validNext.includes(status)) {
        return res.status(400).json({
          error: `Invalid transition from ${currentStatus} to ${status}`,
          code: 'INVALID_TRANSITION',
        });
      }

      // Check if stock deduction needed (deduct once when moving to Preparing or Ready)
      const patchData: Record<string, any> = { status, updatedAt: new Date().toISOString() };

      if ((status === 'Preparing' || status === 'Ready') && !order.stockDeducted) {
        patchData.stockDeducted = true;
      }

      const result = await patchResourceItem('orders', id, version ?? order.version, patchData, {
        status,
      });

      if (result.conflict) {
        return res.status(409).json({
          error: 'Order was updated by another terminal',
          code: 'VERSION_CONFLICT',
          current: result.currentRow,
        });
      }

      const updated = result.updatedRow;
      broadcastSSE({
        resource: 'orders',
        id,
        action: 'upsert',
        version: updated.version,
        row: updated,
      });

      return res.json(updated);
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  }
);

// Idempotent Seeding Trigger (Admin only)
apiRouter.post('/seed', requireAuth, requireRole(['admin']), async (_req: Request, res: Response) => {
  try {
    const result = await runFullSeed();
    res.json({ success: true, ...result });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Seeding failed' });
  }
});

