/** Shapes of the data the API sends and receives. Prices are always integer cents. */

export interface Category {
  slug: string;
  name: string;
}

export interface Product {
  _id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  price: number;
  images: string[];
  stock: number;
  sizes: string[];
  featured: boolean;
  active?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface OpeningHours {
  day: string;
  open: string | null;
  close: string | null;
}

/** Shop details the owner edits in the dashboard (Shop settings). */
export interface ShopSettings {
  name: string;
  tagline: string;
  about: string;
  address: { line1: string; line2: string; city: string; state: string; zip: string };
  phone: string;
  email: string;
  social: { instagram: string; facebook: string };
  hours: OpeningHours[];
  pickupNote: string;
  paymentNote: string;
  /** Optional customer emails on status changes. Only sent to the dashboard, not the public site. */
  notifications: { orderReady: boolean; orderCancelled: boolean };
}

/** What the public site gets: shop details (minus dashboard-only switches) plus the category list. */
export type SiteInfo = Omit<ShopSettings, 'notifications'> & { categories: Category[] };

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  price: number;
  image: string;
  size: string;
  quantity: number;
  /** Stock when added. The server re-checks at checkout. */
  stock: number;
}

export interface OrderRequest {
  customer: { name: string; email: string; phone: string };
  items: { productId: string; size: string; quantity: number }[];
  notes: string;
  /** Honeypot: must stay empty. */
  website: string;
}

export interface OrderLine {
  name: string;
  slug: string;
  image: string;
  price: number;
  size: string;
  quantity: number;
}

export interface OrderConfirmation {
  orderNumber: string;
  customer: { name: string; email: string };
  items: OrderLine[];
  total: number;
  createdAt: string;
}

export const ORDER_STATUSES = ['new', 'in_progress', 'ready', 'completed', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABELS: Record<OrderStatus, string> = {
  new: 'New',
  in_progress: 'In progress',
  ready: 'Ready for pick-up',
  completed: 'Picked up',
  cancelled: 'Cancelled',
};

/** Mirrors the server rules: which next steps are offered for each status. */
export const STATUS_ACTIONS: Record<OrderStatus, { to: OrderStatus; label: string; danger?: boolean }[]> = {
  new: [
    { to: 'in_progress', label: 'Start working on it' },
    { to: 'ready', label: 'Mark ready for pick-up' },
    { to: 'cancelled', label: 'Cancel order', danger: true },
  ],
  in_progress: [
    { to: 'ready', label: 'Mark ready for pick-up' },
    { to: 'cancelled', label: 'Cancel order', danger: true },
  ],
  ready: [
    { to: 'completed', label: 'Mark picked up' },
    { to: 'cancelled', label: 'Cancel order', danger: true },
  ],
  completed: [],
  cancelled: [],
};

export interface OrderRow {
  _id: string;
  orderNumber: string;
  customer: { name: string; email: string; phone: string };
  items: { quantity: number }[];
  total: number;
  status: OrderStatus;
  createdAt: string;
}

export interface Order extends OrderRow {
  items: (OrderLine & { quantity: number; product: string })[];
  subtotal: number;
  fulfillment: 'pickup';
  paymentStatus: 'unpaid' | 'paid';
  customerNotes: string;
  staffNotes: string;
  statusHistory: { status: OrderStatus; at: string; by: string; note: string; customerEmailed?: boolean }[];
}

export type Role = 'admin' | 'employee';

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface DashboardSummary {
  byStatus: Record<OrderStatus, number>;
  lowStock: { _id: string; name: string; slug: string; stock: number }[];
}

export type ProductInput = Omit<Product, '_id' | 'createdAt' | 'updatedAt'>;
