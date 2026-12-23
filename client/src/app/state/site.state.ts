import { inject } from '@angular/core';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { createActionGroup, createFeature, createReducer, emptyProps, on, props } from '@ngrx/store';
import { catchError, exhaustMap, map, of } from 'rxjs';
import { ApiService, apiError } from '../core/api.service';
import type { SiteInfo } from '../core/models';

/** Shop name, address, hours etc. Loaded once when the app starts. */

export const SiteActions = createActionGroup({
  source: 'Site',
  events: {
    Load: emptyProps(),
    'Load Success': props<{ site: SiteInfo }>(),
    'Load Failure': props<{ error: string }>(),
  },
});

interface SiteState {
  site: SiteInfo | null;
  error: string | null;
}

const initialState: SiteState = { site: null, error: null };

export const siteFeature = createFeature({
  name: 'site',
  reducer: createReducer(
    initialState,
    on(SiteActions.loadSuccess, (state, { site }) => ({ ...state, site, error: null })),
    on(SiteActions.loadFailure, (state, { error }) => ({ ...state, error })),
  ),
});

export const loadSite = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(SiteActions.load),
      exhaustMap(() =>
        api.site().pipe(
          map((site) => SiteActions.loadSuccess({ site })),
          catchError((err) => of(SiteActions.loadFailure({ error: apiError(err).message }))),
        ),
      ),
    ),
  { functional: true },
);

export const siteEffects = { loadSite };
