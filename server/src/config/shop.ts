/**
 * Shop details shown on the website and in emails.
 * PLACEHOLDER content — swap in the real business info once we have it (see TODO.md).
 */
export const shop = {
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
  /** One entry per day, in display order. Use null for closed. */
  hours: [
    { day: 'Monday', open: null, close: null },
    { day: 'Tuesday', open: '10:00 AM', close: '5:00 PM' },
    { day: 'Wednesday', open: '10:00 AM', close: '5:00 PM' },
    { day: 'Thursday', open: '10:00 AM', close: '7:00 PM' },
    { day: 'Friday', open: '10:00 AM', close: '7:00 PM' },
    { day: 'Saturday', open: '9:00 AM', close: '5:00 PM' },
    { day: 'Sunday', open: '11:00 AM', close: '3:00 PM' },
  ] as { day: string; open: string | null; close: string | null }[],
  pickupNote:
    'Orders are pick-up only for now. We will email you when your order is ready, usually within 3–5 days.',
  paymentNote:
    'No payment is taken online yet. Submitting an order sends us a request — we will contact you to confirm and arrange payment at pick-up.',
} as const;

export function formatAddress(): string {
  const a = shop.address;
  return [a.line1, a.line2, `${a.city}, ${a.state} ${a.zip}`].filter(Boolean).join(', ');
}
