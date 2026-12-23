/**
 * Starting values for the shop details shown on the website and in emails.
 * The live values are stored in MongoDB and edited from the dashboard (Admin → Shop settings);
 * these are used only until the first save, and to fill in any setting added later.
 * PLACEHOLDER content — the owner replaces it from the dashboard (see TODO.md).
 */

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export type Day = (typeof DAYS)[number];

export interface OpeningHours {
  day: Day;
  /** e.g. "10:00 AM". Both null means closed. */
  open: string | null;
  close: string | null;
}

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
  /** Optional customer emails when staff change an order's status. */
  notifications: { orderReady: boolean; orderCancelled: boolean };
}

export const defaultShopSettings: ShopSettings = {
  name: 'Sun & Fern Print Co.',
  tagline: 'Hand sun-printed goods, made one at a time.',
  about:
    'Every piece is printed by sunlight. Real ferns, wildflowers and leaves are laid by hand onto fabric, leather and glass, then exposed to the sun to leave a one-of-a-kind botanical print. No two are exactly alike.',
  address: {
    line1: '123 Placeholder Ave',
    line2: '',
    city: 'Your Town',
    state: 'ST',
    zip: '00000',
  },
  phone: '(555) 010-0000',
  email: 'hello@example.com',
  social: {
    instagram: 'https://instagram.com/',
    facebook: 'https://facebook.com/',
  },
  hours: [
    { day: 'Monday', open: null, close: null },
    { day: 'Tuesday', open: '10:00 AM', close: '5:00 PM' },
    { day: 'Wednesday', open: '10:00 AM', close: '5:00 PM' },
    { day: 'Thursday', open: '10:00 AM', close: '7:00 PM' },
    { day: 'Friday', open: '10:00 AM', close: '7:00 PM' },
    { day: 'Saturday', open: '9:00 AM', close: '5:00 PM' },
    { day: 'Sunday', open: '11:00 AM', close: '3:00 PM' },
  ],
  pickupNote:
    'Orders are pick-up only for now. We will email you when your order is ready, usually within 3–5 days.',
  paymentNote:
    'No payment is taken online yet. Submitting an order sends us a request — we will contact you to confirm and arrange payment at pick-up.',
  notifications: { orderReady: true, orderCancelled: true },
};

export function formatAddress(shop: Pick<ShopSettings, 'address'>): string {
  const a = shop.address;
  const cityLine = [a.city, [a.state, a.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return [a.line1, a.line2, cityLine].filter(Boolean).join(', ');
}

export function formatHours(shop: Pick<ShopSettings, 'hours'>): string[] {
  return shop.hours.map((h) => `${h.day}: ${h.open && h.close ? `${h.open} – ${h.close}` : 'Closed'}`);
}
