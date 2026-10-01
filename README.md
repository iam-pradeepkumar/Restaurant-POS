# Green Leaf Restaurant POS ("Good Food • Happy People")

A role-based, production-ready Restaurant Point of Sale (POS) web application designed for four key restaurant operations: **Waiter**, **Kitchen**, **Cashier (Billing Counter)**, and **Admin Dashboard**.

---

## 1. Role-Based Login & Credentials

Log in using an Employee ID and Password. The system automatically detects the employee's role and directs them to their dedicated dashboard:

| Role | Default Employee | Employee ID | Password | Target Dashboard |
|------|------------------|-------------|----------|------------------|
| **Waiter** | Ravi | `EMP-101` | `password123` | `/waiter` |
| **Kitchen Manager** | Chef Suresh | `EMP-201` | `password123` | `/kitchen` |
| **Cashier** | Riya | `EMP-301` | `password123` | `/billing` |
| **Admin** | Priya Sharma | `EMP-401` | `password123` | `/admin` |

> **Admin Account Creation**: The restaurant Admin can navigate to **Staff Management**, create new employees with any custom Name, Role, Employee ID (e.g. `EMP-501`), Phone, and Password. The new employee can immediately log in from the login screen.

---

## 2. Customer WhatsApp e-Bill Integration (`wa.me`)

1. **Phone Number Collection by Waiter**:
   - When seating guests or taking an order in the Cart screen, the waiter can input the guest's **WhatsApp phone number** (10 digits) and Customer Name.
   - The phone number is linked to the table's open order round and active bill.
2. **Instant Delivery at Cashier**:
   - At the Billing Counter, the cashier sees the customer's WhatsApp number collected by the waiter.
   - The cashier clicks **"Send via WhatsApp"** (highlighted in WhatsApp green `#25D366`).
   - Generates a formatted tax invoice with item breakdown, GST, subtotal, and thank-you message.
   - Automatically opens WhatsApp via `https://wa.me/91<PHONE>?text=<ENCODED_BILL>` so the customer receives their digital bill instantly.
   - Cashier can also copy the formatted bill text with one click or print an 80mm thermal receipt.

---

## 3. Real-Time Data Flow Diagram

```
                 [ Waiter App (Mobile) ]
              - Seat Guests (Table 1-12)
              - Collect Customer WhatsApp (+91 XXXXXXXXXX)
              - Add Menu Items to Cart
              - Add Chef Instructions
              - "Send to Kitchen" Action
                           │
                           ▼
          ┌───────────────────────────────────┐
          │  Local Repository + BroadcastSync  │
          │     (BroadcastChannel + Storage)  │
          └───────────────────────────────────┘
              │                  │                  │
              ▼                  ▼                  ▼
      [ Kitchen Display ]  [ Billing Counter ]  [ Admin Portal ]
      - Live Chime Audio   - Table Occupancy    - Live KPIs
      - Ticket Stepper     - Customer WhatsApp  - Daily Sales Area Chart
        (Pending →           Phone Display      - Category Donut
         Preparing →       - WhatsApp Invoice   - Inventory Alerts
         Ready →             Delivery (wa.me)   - Staff Management
         Delivered)        - Cash & UPI Calc      (Create Accounts)
      - Recipe Stock Deduct- Free Table         - Reset Demo Data
```

---

## 4. Tech Stack

- **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **React Router 7** with `ProtectedRoute` role guards
- **Recharts** for sales & category charts
- **Lucide React** for icons
- **Web Audio API** for synthesized kitchen chimes
- **BroadcastChannel API** for real-time multi-tab synchronization
- **WhatsApp Direct API** (`wa.me`) for paperless digital invoices
