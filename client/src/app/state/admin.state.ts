import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { createActionGroup, createFeature, createReducer, emptyProps, on, props } from '@ngrx/store';
import { catchError, concatMap, exhaustMap, map, mergeMap, of, switchMap, tap } from 'rxjs';
import { ApiService, apiError } from '../core/api.service';
import type { DashboardSummary, Order, OrderRow, OrderStatus, Product, ProductInput, ShopSettings } from '../core/models';
import { ProductActions } from './products.state';
import { SiteActions } from './site.state';

/** Owner / employee dashboard: orders, summary counts, product management and shop settings. */

export const AdminActions = createActionGroup({
  source: 'Admin',
  events: {
    'Load Summary': emptyProps(),
    'Summary Loaded': props<{ summary: DashboardSummary }>(),

    'Load Orders': props<{ status: string }>(),
    'Orders Loaded': props<{ orders: OrderRow[] }>(),
    'Load Order': props<{ id: string }>(),
    'Order Loaded': props<{ order: Order }>(),
    'Change Status': props<{ id: string; status: OrderStatus; note: string }>(),
    'Save Staff Notes': props<{ id: string; staffNotes: string }>(),
    'Order Updated': props<{ order: Order; notice: string }>(),

    'Load Products': emptyProps(),
    'Products Loaded': props<{ products: Product[] }>(),
    'Save Product': props<{ id: string | null; data: Partial<ProductInput>; stay?: boolean }>(),
    'Product Saved': props<{ product: Product; created: boolean; stay?: boolean }>(),
    'Delete Product': props<{ id: string }>(),
    'Product Deleted': props<{ id: string }>(),

    'Load Settings': emptyProps(),
    'Settings Loaded': props<{ settings: ShopSettings }>(),
    'Save Settings': props<{ settings: ShopSettings }>(),
    'Settings Saved': props<{ settings: ShopSettings }>(),

    Failure: props<{ error: string }>(),
    'Dismiss Notice': emptyProps(),
  },
});

interface AdminState {
  summary: DashboardSummary | null;
  orders: OrderRow[];
  ordersFilter: string;
  ordersLoading: boolean;
  order: Order | null;
  orderLoading: boolean;
  products: Product[];
  productsLoading: boolean;
  settings: ShopSettings | null;
  settingsLoading: boolean;
  saving: boolean;
  notice: { text: string; kind: 'ok' | 'error' } | null;
}

const initialState: AdminState = {
  summary: null,
  orders: [],
  ordersFilter: 'open',
  ordersLoading: false,
  order: null,
  orderLoading: false,
  products: [],
  productsLoading: false,
  settings: null,
  settingsLoading: false,
  saving: false,
  notice: null,
};

export const adminFeature = createFeature({
  name: 'admin',
  reducer: createReducer(
    initialState,
    on(AdminActions.summaryLoaded, (s, { summary }) => ({ ...s, summary })),
    on(AdminActions.loadOrders, (s, { status }) => ({ ...s, ordersLoading: true, ordersFilter: status })),
    on(AdminActions.ordersLoaded, (s, { orders }) => ({ ...s, orders, ordersLoading: false })),
    on(AdminActions.loadOrder, (s, { id }) => ({ ...s, orderLoading: true, order: s.order?._id === id ? s.order : null })),
    on(AdminActions.orderLoaded, (s, { order }) => ({ ...s, order, orderLoading: false })),
    on(AdminActions.changeStatus, AdminActions.saveStaffNotes, AdminActions.saveProduct, AdminActions.deleteProduct, AdminActions.saveSettings, (s) => ({
      ...s,
      saving: true,
    })),
    on(AdminActions.orderUpdated, (s, { order, notice }) => ({
      ...s,
      saving: false,
      order,
      orders: s.orders.map((o) => (o._id === order._id ? { ...o, status: order.status } : o)),
      notice: { text: notice, kind: 'ok' as const },
    })),
    on(AdminActions.loadProducts, (s) => ({ ...s, productsLoading: true })),
    on(AdminActions.productsLoaded, (s, { products }) => ({ ...s, products, productsLoading: false })),
    on(AdminActions.productSaved, (s, { product, created }) => ({
      ...s,
      saving: false,
      products: created ? [...s.products, product] : s.products.map((p) => (p._id === product._id ? product : p)),
      notice: { text: created ? 'Product created' : 'Saved', kind: 'ok' as const },
    })),
    on(AdminActions.productDeleted, (s, { id }) => ({
      ...s,
      saving: false,
      products: s.products.filter((p) => p._id !== id),
      notice: { text: 'Product deleted', kind: 'ok' as const },
    })),
    on(AdminActions.loadSettings, (s) => ({ ...s, settingsLoading: true })),
    on(AdminActions.settingsLoaded, (s, { settings }) => ({ ...s, settings, settingsLoading: false })),
    on(AdminActions.settingsSaved, (s, { settings }) => ({
      ...s,
      settings,
      saving: false,
      notice: { text: 'Shop settings saved. The website is updated.', kind: 'ok' as const },
    })),
    on(AdminActions.failure, (s, { error }) => ({
      ...s,
      saving: false,
      settingsLoading: false,
      ordersLoading: false,
      orderLoading: false,
      productsLoading: false,
      notice: { text: error, kind: 'error' as const },
    })),
    on(AdminActions.dismissNotice, (s) => ({ ...s, notice: null })),
  ),
});

const fail = (err: unknown) => of(AdminActions.failure({ error: apiError(err).message }));

export const loadSummary = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(AdminActions.loadSummary, AdminActions.orderUpdated),
      switchMap(() =>
        api.summary().pipe(
          map((summary) => AdminActions.summaryLoaded({ summary })),
          catchError(() => of(AdminActions.dismissNotice())), // quiet: it's polled in the background
        ),
      ),
    ),
  { functional: true },
);

export const loadOrders = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(AdminActions.loadOrders),
      switchMap(({ status }) => api.orders(status).pipe(map((orders) => AdminActions.ordersLoaded({ orders })), catchError(fail))),
    ),
  { functional: true },
);

export const loadOrder = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(AdminActions.loadOrder),
      switchMap(({ id }) => api.order(id).pipe(map((order) => AdminActions.orderLoaded({ order })), catchError(fail))),
    ),
  { functional: true },
);

export const changeStatus = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(AdminActions.changeStatus),
      concatMap(({ id, status, note }) =>
        api.changeStatus(id, status, note).pipe(
          map((order) => AdminActions.orderUpdated({ order, notice: 'Order status updated' })),
          catchError(fail),
        ),
      ),
    ),
  { functional: true },
);

export const saveStaffNotes = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(AdminActions.saveStaffNotes),
      concatMap(({ id, staffNotes }) =>
        api.saveStaffNotes(id, staffNotes).pipe(
          map((order) => AdminActions.orderUpdated({ order, notice: 'Notes saved' })),
          catchError(fail),
        ),
      ),
    ),
  { functional: true },
);

export const loadProducts = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(AdminActions.loadProducts),
      exhaustMap(() => api.adminProducts().pipe(map((products) => AdminActions.productsLoaded({ products })), catchError(fail))),
    ),
  { functional: true },
);

export const saveProduct = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(AdminActions.saveProduct),
      concatMap(({ id, data, stay }) =>
        (id ? api.updateProduct(id, data) : api.createProduct(data as ProductInput)).pipe(
          map((product) => AdminActions.productSaved({ product, created: !id, stay })),
          catchError(fail),
        ),
      ),
    ),
  { functional: true },
);

export const afterProductSaved = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(AdminActions.productSaved),
      tap(({ product, created, stay }) => {
        if (created) void router.navigate(['/admin/products', product._id], { replaceUrl: true });
        else if (!stay) void router.navigate(['/admin/products']);
      }),
    ),
  { functional: true, dispatch: false },
);

/** Keep the public catalog in sync after staff edit products. */
export const refreshCatalog = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(AdminActions.productSaved, AdminActions.productDeleted, AdminActions.orderUpdated),
      map(() => ProductActions.loadAll()),
    ),
  { functional: true },
);

export const deleteProduct = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService), router = inject(Router)) =>
    actions$.pipe(
      ofType(AdminActions.deleteProduct),
      mergeMap(({ id }) =>
        api.deleteProduct(id).pipe(
          tap(() => void router.navigate(['/admin/products'])),
          map(() => AdminActions.productDeleted({ id })),
          catchError(fail),
        ),
      ),
    ),
  { functional: true },
);

export const loadSettings = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(AdminActions.loadSettings),
      exhaustMap(() => api.shopSettings().pipe(map((settings) => AdminActions.settingsLoaded({ settings })), catchError(fail))),
    ),
  { functional: true },
);

export const saveSettings = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(AdminActions.saveSettings),
      concatMap(({ settings }) =>
        api.saveShopSettings(settings).pipe(
          map((saved) => AdminActions.settingsSaved({ settings: saved })),
          catchError((err) => {
            // Show the first field problem too, since the server checks a few things the form doesn't.
            const { message, fields } = apiError(err);
            const first = Object.entries(fields).find(([, m]) => m);
            return of(AdminActions.failure({ error: first ? `${message} (${first[0]}: ${first[1]})` : message }));
          }),
        ),
      ),
    ),
  { functional: true },
);

/** The public header, footer and home page read shop info from the site state: reload it after a save. */
export const refreshSite = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(AdminActions.settingsSaved),
      map(() => SiteActions.load()),
    ),
  { functional: true },
);

export const adminEffects = {
  loadSummary,
  loadOrders,
  loadOrder,
  changeStatus,
  saveStaffNotes,
  loadProducts,
  saveProduct,
  afterProductSaved,
  refreshCatalog,
  deleteProduct,
  loadSettings,
  saveSettings,
  refreshSite,
};
