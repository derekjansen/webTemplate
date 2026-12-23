import { type ActionReducer, createActionGroup, createFeature, createReducer, createSelector, emptyProps, on, props } from '@ngrx/store';
import type { CartItem } from '../core/models';
import { ProductActions } from './products.state';

/** Shopping cart. Saved in localStorage so it survives refreshes and coming back later. */

export const MAX_QTY_PER_LINE = 20;
const STORAGE_KEY = 'sf_cart_v1';

export const CartActions = createActionGroup({
  source: 'Cart',
  events: {
    Add: props<{ item: CartItem }>(),
    'Set Quantity': props<{ productId: string; size: string; quantity: number }>(),
    Remove: props<{ productId: string; size: string }>(),
    Clear: emptyProps(),
  },
});

export interface CartState {
  items: CartItem[];
}

const sameLine = (a: { productId: string; size: string }, b: { productId: string; size: string }) =>
  a.productId === b.productId && a.size === b.size;

const maxFor = (item: CartItem) => Math.max(0, Math.min(item.stock, MAX_QTY_PER_LINE));

function loadSaved(): CartState {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    const parsed = raw ? (JSON.parse(raw) as CartState) : null;
    if (parsed && Array.isArray(parsed.items)) {
      return { items: parsed.items.filter((i) => i && typeof i.productId === 'string' && i.quantity > 0) };
    }
  } catch {
    /* ignore corrupt storage */
  }
  return { items: [] };
}

export const cartFeature = createFeature({
  name: 'cart',
  reducer: createReducer<CartState>(
    loadSaved(),
    on(CartActions.add, (state, { item }) => {
      const existing = state.items.find((i) => sameLine(i, item));
      if (existing) {
        const quantity = Math.min(existing.quantity + item.quantity, maxFor(item));
        return { items: state.items.map((i) => (sameLine(i, item) ? { ...item, quantity } : i)) };
      }
      return { items: [...state.items, { ...item, quantity: Math.min(item.quantity, maxFor(item)) }] };
    }),
    on(CartActions.setQuantity, (state, { productId, size, quantity }) => ({
      items: state.items
        .map((i) => (sameLine(i, { productId, size }) ? { ...i, quantity: Math.min(Math.max(0, quantity), maxFor(i)) } : i))
        .filter((i) => i.quantity > 0),
    })),
    on(CartActions.remove, (state, line) => ({ items: state.items.filter((i) => !sameLine(i, line)) })),
    on(CartActions.clear, () => ({ items: [] })),
    // When fresh product data arrives, update prices/stock in the cart and cap quantities.
    on(ProductActions.loadAllSuccess, (state, { products }) => {
      const byId = new Map(products.map((p) => [p._id, p]));
      return {
        items: state.items.map((i) => {
          const p = byId.get(i.productId);
          if (!p) return { ...i, stock: 0 };
          const updated = { ...i, name: p.name, price: p.price, stock: p.stock, image: p.images[0] ?? i.image };
          return { ...updated, quantity: Math.min(i.quantity, Math.max(1, maxFor(updated))) };
        }),
      };
    }),
  ),
  extraSelectors: ({ selectItems }) => ({
    selectCount: createSelector(selectItems, (items) => items.reduce((n, i) => n + i.quantity, 0)),
    selectSubtotal: createSelector(selectItems, (items) => items.reduce((sum, i) => sum + i.price * i.quantity, 0)),
  }),
});

/** Meta-reducer that writes the cart to localStorage whenever it changes. */
export function cartStorageMetaReducer<S extends { cart?: CartState }>(reducer: ActionReducer<S>): ActionReducer<S> {
  return (state, action) => {
    const next = reducer(state, action);
    if (next.cart && next.cart !== state?.cart) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next.cart));
      } catch {
        /* storage full or disabled */
      }
    }
    return next;
  };
}
