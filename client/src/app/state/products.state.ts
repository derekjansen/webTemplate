import { inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { createEntityAdapter, type EntityState } from '@ngrx/entity';
import { createActionGroup, createFeature, createReducer, createSelector, emptyProps, on, props } from '@ngrx/store';
import { catchError, exhaustMap, map, of, switchMap } from 'rxjs';
import { ApiService, apiError } from '../core/api.service';
import type { Product } from '../core/models';

/** Public shop catalog. Small enough (dozens of items) to load once and filter in the browser. */

export const ProductActions = createActionGroup({
  source: 'Products',
  events: {
    'Load All': emptyProps(),
    'Load All Success': props<{ products: Product[] }>(),
    'Load All Failure': props<{ error: string }>(),
    'Load One': props<{ slug: string }>(),
    'Load One Success': props<{ product: Product; related: Product[] }>(),
    'Load One Failure': props<{ slug: string; error: string }>(),
  },
});

interface ProductsState extends EntityState<Product> {
  loaded: boolean;
  loading: boolean;
  error: string | null;
  /** Related products per slug, for the "you might also like" row. */
  related: Record<string, string[]>;
  detailLoading: boolean;
  detailError: string | null;
}

const adapter = createEntityAdapter<Product>({ selectId: (p) => p._id });

const initialState: ProductsState = adapter.getInitialState({
  loaded: false,
  loading: false,
  error: null,
  related: {},
  detailLoading: false,
  detailError: null,
});

export const productsFeature = createFeature({
  name: 'products',
  reducer: createReducer(
    initialState,
    on(ProductActions.loadAll, (s) => ({ ...s, loading: true, error: null })),
    on(ProductActions.loadAllSuccess, (s, { products }) =>
      adapter.setAll(products, { ...s, loading: false, loaded: true }),
    ),
    on(ProductActions.loadAllFailure, (s, { error }) => ({ ...s, loading: false, error })),
    on(ProductActions.loadOne, (s) => ({ ...s, detailLoading: true, detailError: null })),
    on(ProductActions.loadOneSuccess, (s, { product, related }) =>
      adapter.upsertMany([product, ...related], {
        ...s,
        detailLoading: false,
        related: { ...s.related, [product.slug]: related.map((r) => r._id) },
      }),
    ),
    on(ProductActions.loadOneFailure, (s, { error }) => ({ ...s, detailLoading: false, detailError: error })),
  ),
  extraSelectors: ({ selectProductsState, selectEntities }) => {
    const { selectAll } = adapter.getSelectors(selectProductsState);
    return {
      selectAll,
      selectFeatured: createSelector(selectAll, (all) => all.filter((p) => p.featured)),
      selectBySlug: (slug: string) => createSelector(selectAll, (all) => all.find((p) => p.slug === slug) ?? null),
      selectRelatedFor: (slug: string) =>
        createSelector(selectProductsState, selectEntities, (s, entities) =>
          (s.related[slug] ?? []).map((id) => entities[id]).filter((p): p is Product => !!p),
        ),
    };
  },
});

export const loadAllProducts = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(ProductActions.loadAll),
      exhaustMap(() =>
        api.products().pipe(
          map((products) => ProductActions.loadAllSuccess({ products })),
          catchError((err) => of(ProductActions.loadAllFailure({ error: apiError(err).message }))),
        ),
      ),
    ),
  { functional: true },
);

export const loadOneProduct = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(ProductActions.loadOne),
      switchMap(({ slug }) =>
        api.product(slug).pipe(
          map(({ product, related }) => ProductActions.loadOneSuccess({ product, related })),
          catchError((err) => of(ProductActions.loadOneFailure({ slug, error: apiError(err).message }))),
        ),
      ),
    ),
  { functional: true },
);

export const productEffects = { loadAllProducts, loadOneProduct };
