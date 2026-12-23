import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { createActionGroup, createFeature, createReducer, emptyProps, on, props } from '@ngrx/store';
import { catchError, exhaustMap, map, of, tap } from 'rxjs';
import { ApiService, apiError } from '../core/api.service';
import type { StaffUser } from '../core/models';

/**
 * Staff login. The session itself lives in an httpOnly cookie the browser JS can't read;
 * this state only remembers who is logged in so the UI can show it.
 */

export const AuthActions = createActionGroup({
  source: 'Auth',
  events: {
    'Check Session': emptyProps(),
    'Session Result': props<{ user: StaffUser | null }>(),
    Login: props<{ email: string; password: string; returnUrl: string }>(),
    'Login Success': props<{ user: StaffUser; returnUrl: string }>(),
    'Login Failure': props<{ error: string }>(),
    Logout: emptyProps(),
    'Logout Done': emptyProps(),
    'Session Expired': emptyProps(),
  },
});

interface AuthState {
  user: StaffUser | null;
  /** True once we've asked the server whether a session exists. */
  checked: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = { user: null, checked: false, loading: false, error: null };

export const authFeature = createFeature({
  name: 'auth',
  reducer: createReducer(
    initialState,
    on(AuthActions.sessionResult, (s, { user }) => ({ ...s, user, checked: true })),
    on(AuthActions.login, (s) => ({ ...s, loading: true, error: null })),
    on(AuthActions.loginSuccess, (s, { user }) => ({ ...s, user, checked: true, loading: false })),
    on(AuthActions.loginFailure, (s, { error }) => ({ ...s, loading: false, error })),
    on(AuthActions.logoutDone, AuthActions.sessionExpired, () => ({ ...initialState, checked: true })),
  ),
});

export const checkSession = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(AuthActions.checkSession),
      exhaustMap(() =>
        api.me().pipe(
          map((user) => AuthActions.sessionResult({ user })),
          catchError(() => of(AuthActions.sessionResult({ user: null }))),
        ),
      ),
    ),
  { functional: true },
);

export const login = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(AuthActions.login),
      exhaustMap(({ email, password, returnUrl }) =>
        api.login(email, password).pipe(
          map((user) => AuthActions.loginSuccess({ user, returnUrl })),
          catchError((err) => of(AuthActions.loginFailure({ error: apiError(err).message }))),
        ),
      ),
    ),
  { functional: true },
);

export const loginRedirect = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(AuthActions.loginSuccess),
      // Only allow redirects inside the admin area (prevents open-redirect tricks).
      tap(({ returnUrl }) => void router.navigateByUrl(returnUrl.startsWith('/admin') ? returnUrl : '/admin')),
    ),
  { functional: true, dispatch: false },
);

export const logout = createEffect(
  (actions$ = inject(Actions), api = inject(ApiService)) =>
    actions$.pipe(
      ofType(AuthActions.logout),
      exhaustMap(() =>
        api.logout().pipe(
          map(() => AuthActions.logoutDone()),
          catchError(() => of(AuthActions.logoutDone())),
        ),
      ),
    ),
  { functional: true },
);

export const toLoginPage = createEffect(
  (actions$ = inject(Actions), router = inject(Router)) =>
    actions$.pipe(
      ofType(AuthActions.logoutDone, AuthActions.sessionExpired),
      tap(() => void router.navigate(['/admin/login'])),
    ),
  { functional: true, dispatch: false },
);

export const authEffects = { checkSession, login, loginRedirect, logout, toLoginPage };
