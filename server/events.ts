import { Response } from 'express';

interface SSEClient {
  id: string;
  res: Response;
  userId?: string;
}

const clients: SSEClient[] = [];

// Broadcast an event to all connected clients
export function broadcastSSE(event: {
  resource: string;
  id: string;
  action: 'upsert' | 'delete';
  version: number;
  row?: any;
  extraEvent?: any;
}) {
  const payload = `data: ${JSON.stringify(event)}\n\n`;
  for (let i = clients.length - 1; i >= 0; i--) {
    const client = clients[i];
    try {
      client.res.write(payload);
    } catch {
      clients.splice(i, 1);
    }
  }
}

export function addSSEClient(id: string, res: Response, userId?: string) {
  clients.push({ id, res, userId });
}

export function removeSSEClient(id: string) {
  const index = clients.findIndex((c) => c.id === id);
  if (index !== -1) {
    clients.splice(index, 1);
  }
}

// 25s Heartbeat ping to keep connections open through reverse proxies (e.g. Render, NGINX)
setInterval(() => {
  for (let i = clients.length - 1; i >= 0; i--) {
    try {
      clients[i].res.write(': heartbeat\n\n');
    } catch {
      clients.splice(i, 1);
    }
  }
}, 25000);
