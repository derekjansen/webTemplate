import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { createActionGroup, createFeature, createReducer, on, props } from '@ngrx/store';
import { catchError, exhaustMap, map, of, tap } from 'rxjs';
import { ApiService, apiError } from '../core/api.service';
import type { OrderConfirmation, OrderRequest } from '../core/models';
import { CartActions } from './cart.state';
import { ProductActions } from './products.state';

/** Submitting the order request at checkout. */

export const CheckoutActions = createActionGroup({
  source: 'Checkout',
  events: {
    Submit: props<{ request: OrderRequest }>(),
    'Submit Success': props<{ order: OrderConfirmation }>(),
    'Submit Failure': props<{ error: string; fields: Record<string, string | undefined> }>(),
  },
});

interface CheckoutState {
  submitting: boolean;
  error: string | null;
  fieldErrors: Record<string, string | undefined>;
  lastOrder: OrderConfirmation | null;
}

const initialState: CheckoutState = { submitting: false, error: null, fieldErrors: {}, lastOrder: null };

export const checkoutFeature = createFeature({
  name: 'checkout',
  reducer: createReducer(
    initialState,
    on(CheckoutActions.submit, (s) => ({ ...s, submitting: true, error: null, fieldErrors: {} })),
    on(CheckoutActions.submitSuccess, (s, { order }) => ({ ...s, submitting: false, lastOrder: order })),
    on(CheckoutActions.submitFailure, (s, { error, fields }) => ({ ...s, submitting: false, error, fieldErrors: fields })),
  ),
});

export const submitOrder = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(CheckoutActions.submit),
      exhaustMap(({ request }) =>
        api.createOrder(request).pipe(
          map((order) => CheckoutActions.submitSuccess({ order })),
          catchError((err) => {
            const { message, fields } = apiError(err);
            return of(CheckoutActions.submitFailure({ error: message, fields }));
          }),
        ),
      ),
    ),
  { functional: true },
);

/** After a successful order: empty the cart, refresh stock numbers, show the confirmation page. */
export const afterOrder = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(CheckoutActions.submitSuccess),
      tap(({ order }) => void router.navigate(['/order', order.orderNumber])),
      exhaustMap(() => [CartActions.clear(), ProductActions.loadAll()]),
    ),
  { functional: true },
);

/** If checkout failed because of stock, refresh product data so the cart shows current numbers. */
export const refreshAfterFailure = createEffect(
  (actions$ = inject(Actions)) =>
    actions$.pipe(
      ofType(CheckoutActions.submitFailure),
      map(() => ProductActions.loadAll()),
    ),
  { functional: true },
);

export const checkoutEffects = { submitOrder, afterOrder, refreshAfterFailure };
