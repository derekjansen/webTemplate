import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Store } from '@ngrx/store';
import { filter, map, take } from 'rxjs';
import { AuthActions, authFeature } from '../state/auth.state';

/** Only logged-in staff can open /admin pages. The server enforces this too; this is just for UX. */
export const staffGuard: CanActivateFn = (_route, state) => {
  const store = inject(Store);
  const router = inject(Router);
  store
    .select(authFeature.selectChecked)
    .pipe(take(1))
    .subscribe((checked) => {
      if (!checked) store.dispatch(AuthActions.checkSession());
    });
  return store.select(authFeature.selectAuthState).pipe(
    filter((s) => s.checked),
    take(1),
    map((s) => (s.user ? true : router.createUrlTree(['/admin/login'], { queryParams: { returnUrl: state.url } }))),
  );
};
