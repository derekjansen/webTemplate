/**
 * PLACEHOLDER catalog: 30 made-up sun-printed products so we can build and test the shop.
 * Replace with the real catalog (via the dashboard) once we have it. See TODO.md.
 * `art` only drives the generated placeholder images (npm run images).
 */

export type ArtItem =
  | 'tee'
  | 'sweatshirt'
  | 'tote'
  | 'crossbody'
  | 'clutch'
  | 'wallet'
  | 'keychain'
  | 'ornament'
  | 'ornament-trio'
  | 'disc'
  | 'print'
  | 'towel'
  | 'pillow'
  | 'cards';
export type ArtMotif = 'fern' | 'leaf' | 'daisy' | 'ginkgo' | 'grass' | 'lace';
export type ArtTone = 'indigo' | 'sky' | 'sage' | 'tan' | 'chestnut' | 'espresso' | 'natural' | 'wood';

export interface SeedProduct {
  name: string;
  slug: string;
  category: 'clothing' | 'bags' | 'ornaments' | 'home';
  price: number; // cents
  stock: number;
  sizes?: string[];
  featured?: boolean;
  description: string;
  art: { item: ArtItem; motif: ArtMotif; tone: ArtTone };
}

const ADULT = ['XS', 'S', 'M', 'L', 'XL', '2XL'];
const KIDS = ['2T', '3T', '4T', 'Youth S', 'Youth M'];

const CARE = {
  clothing:
    'Printed on soft, pre-washed cotton. Wash cold, inside out, with a phosphate-free detergent, and hang to dry so the blues stay bright.',
  bags: 'Vegetable-tanned leather, sun-printed by hand and sealed. The print deepens and the leather softens with use. Keep it away from long soaks.',
  ornaments: 'Comes with a ribbon for hanging and a little box, ready to give as a gift.',
  home: 'Each piece is printed on its own and signed on the back.',
};

const UNIQUE =
  'Every piece is printed by sunlight with real plants laid out by hand, so yours will be one of a kind: slight differences in shade and placement are part of the charm.';

function p(
  name: string,
  category: SeedProduct['category'],
  price: number,
  stock: number,
  art: SeedProduct['art'],
  blurb: string,
  extra: Partial<SeedProduct> = {},
): SeedProduct {
  const slug = name
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return {
    name,
    slug,
    category,
    price,
    stock,
    art,
    description: `${blurb}\n\n${UNIQUE}\n\n${CARE[category]}`,
    ...extra,
  };
}

export const PLACEHOLDER_PRODUCTS: SeedProduct[] = [
  // ---------- Clothing ----------
  p('Fern Frond Tee', 'clothing', 3800, 14, { item: 'tee', motif: 'fern', tone: 'indigo' },
    'Our best seller: a classic crew-neck tee with full-size woodland fern fronds sweeping up from the hem.',
    { sizes: ADULT, featured: true }),
  p("Queen Anne's Lace Tee", 'clothing', 3800, 9, { item: 'tee', motif: 'lace', tone: 'sky' },
    "Delicate Queen Anne's lace blossoms printed in a lighter sky blue. Light, airy and summery.",
    { sizes: ADULT }),
  p('Ginkgo Leaf Tee', 'clothing', 3800, 6, { item: 'tee', motif: 'ginkgo', tone: 'indigo' },
    'Scattered ginkgo leaves, collected in fall, on a relaxed-fit tee.',
    { sizes: ADULT }),
  p('Wild Daisy Tee', 'clothing', 3600, 11, { item: 'tee', motif: 'daisy', tone: 'sage' },
    'Wild daisies sun-printed in a soft sage green using plant-safe fabric paint.',
    { sizes: ADULT }),
  p('Meadow Grass Tee', 'clothing', 3600, 2, { item: 'tee', motif: 'grass', tone: 'sky' },
    'Tall meadow grasses and seed heads rising from the hem.',
    { sizes: ADULT }),
  p('Botanical Crewneck Sweatshirt', 'clothing', 6200, 7, { item: 'sweatshirt', motif: 'fern', tone: 'indigo' },
    'A heavyweight crewneck covered in ferns. The one you will reach for on every chilly morning.',
    { sizes: ADULT, featured: true }),
  p('Ginkgo Crewneck Sweatshirt', 'clothing', 6200, 5, { item: 'sweatshirt', motif: 'ginkgo', tone: 'sage' },
    'Soft fleece-lined crewneck with ginkgo leaves across the chest and sleeves.',
    { sizes: ADULT }),
  p('Wildflower Crewneck Sweatshirt', 'clothing', 6200, 0, { item: 'sweatshirt', motif: 'daisy', tone: 'indigo' },
    'A cozy crewneck sprinkled with wildflowers gathered from the back field.',
    { sizes: ADULT }),
  p('Kids Fern Tee', 'clothing', 2600, 10, { item: 'tee', motif: 'fern', tone: 'sky' },
    'A mini version of our Fern Frond Tee for little explorers.',
    { sizes: KIDS }),

  // ---------- Leather & Bags ----------
  p('Fern Leather Crossbody', 'bags', 12800, 3, { item: 'crossbody', motif: 'fern', tone: 'tan' },
    'An everyday crossbody in natural tan leather with a sun-printed fern on the flap. Adjustable strap, magnetic close, inside pocket.',
    { featured: true }),
  p('Ginkgo Leather Crossbody', 'bags', 12800, 2, { item: 'crossbody', motif: 'ginkgo', tone: 'chestnut' },
    'Our crossbody in rich chestnut leather with ginkgo leaves printed across the flap.'),
  p('Daisy Leather Clutch', 'bags', 8400, 4, { item: 'clutch', motif: 'daisy', tone: 'tan' },
    'A slim envelope clutch with a scattering of daisies. Fits a phone, keys and cards.'),
  p('Leaf Leather Clutch', 'bags', 8400, 1, { item: 'clutch', motif: 'leaf', tone: 'espresso' },
    'Deep espresso leather with oversized garden leaves. A little dressier.'),
  p('Fern Card Wallet', 'bags', 4200, 12, { item: 'wallet', motif: 'fern', tone: 'tan' },
    'A minimal card wallet with four slots and a center pocket.'),
  p('Ginkgo Card Wallet', 'bags', 4200, 8, { item: 'wallet', motif: 'ginkgo', tone: 'chestnut' },
    'The card wallet in chestnut, with a single ginkgo leaf.'),
  p('Leaf Leather Keychain', 'bags', 1800, 20, { item: 'keychain', motif: 'leaf', tone: 'tan' },
    'A small leather key fob with a sun-printed leaf and a solid brass ring. A great little gift.'),
  p("Queen Anne's Lace Canvas Tote", 'bags', 6800, 6, { item: 'tote', motif: 'lace', tone: 'indigo' },
    'A sturdy canvas market tote with leather handles and a full-size cyanotype panel.',
    { featured: true }),

  // ---------- Ornaments ----------
  p('Fern Glass Ornament', 'ornaments', 2200, 18, { item: 'ornament', motif: 'fern', tone: 'indigo' },
    'A glass ball ornament with a tiny fern frond inside a cyanotype print.',
    { featured: true }),
  p("Queen Anne's Lace Ornament", 'ornaments', 2200, 15, { item: 'ornament', motif: 'lace', tone: 'sky' },
    "A sky-blue glass ornament with a Queen Anne's lace bloom."),
  p('Ginkgo Glass Ornament', 'ornaments', 2200, 0, { item: 'ornament', motif: 'ginkgo', tone: 'indigo' },
    'A single ginkgo leaf, preserved in deep blue.'),
  p('Daisy Glass Ornament', 'ornaments', 2200, 9, { item: 'ornament', motif: 'daisy', tone: 'sky' },
    'Cheerful daisies on a sky-blue glass ball.'),
  p('Meadow Grass Ornament', 'ornaments', 2000, 7, { item: 'ornament', motif: 'grass', tone: 'sage' },
    'Wispy grasses printed in sage. Pairs beautifully with the blues.'),
  p('Botanical Ornament Trio', 'ornaments', 5800, 5, { item: 'ornament-trio', motif: 'leaf', tone: 'indigo' },
    'A set of three glass ornaments, fern, leaf and daisy, in a gift box.',
    { featured: true }),
  p('Wooden Leaf Ornament', 'ornaments', 1600, 25, { item: 'disc', motif: 'leaf', tone: 'wood' },
    'A flat birch-wood slice with a cyanotype leaf print and a twine hanger.'),

  // ---------- Home & Paper (placeholder 4th category: confirm with the owner) ----------
  p('Fern Cyanotype Print 8x10', 'home', 4500, 10, { item: 'print', motif: 'fern', tone: 'indigo' },
    'An original 8x10 cyanotype on heavy watercolor paper. Unframed; fits a standard 11x14 frame with a mat.'),
  p("Queen Anne's Lace Print 11x14", 'home', 6500, 4, { item: 'print', motif: 'lace', tone: 'sky' },
    "An original 11x14 cyanotype of Queen Anne's lace. Unframed."),
  p('Ginkgo Tea Towel', 'home', 2400, 12, { item: 'towel', motif: 'ginkgo', tone: 'indigo' },
    'A soft flour-sack cotton tea towel with ginkgo leaves.'),
  p('Wildflower Tea Towel', 'home', 2400, 3, { item: 'towel', motif: 'daisy', tone: 'sky' },
    'A flour-sack tea towel scattered with wildflowers.'),
  p('Fern Throw Pillow Cover', 'home', 4800, 6, { item: 'pillow', motif: 'fern', tone: 'indigo' },
    'An 18x18 linen-blend pillow cover with a hidden zipper. Insert not included.'),
  p('Botanical Notecard Set', 'home', 1800, 16, { item: 'cards', motif: 'leaf', tone: 'sky' },
    'Six blank notecards with envelopes, each with a different botanical print.'),
];

export const IMAGES_PER_PRODUCT = 3;
export const imageUrlsFor = (slug: string) =>
  Array.from({ length: IMAGES_PER_PRODUCT }, (_, i) => `/media/products/${slug}-${i + 1}.svg`);
