import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Store } from '@ngrx/store';
import { catchError, throwError } from 'rxjs';
import { AuthActions } from '../state/auth.state';

/** If an admin API call says "not logged in" (401), send the user back to the login page. */
export const sessionInterceptor: HttpInterceptorFn = (req, next) => {
  const store = inject(Store);
  return next(req).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401 && req.url.startsWith('/api/admin')) {
        store.dispatch(AuthActions.sessionExpired());
      }
      return throwError(() => err);
    }),
  );
};
