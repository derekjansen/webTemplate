import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, TitleStrategy, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideEffects } from '@ngrx/effects';
import { provideStore } from '@ngrx/store';
import { provideStoreDevtools } from '@ngrx/store-devtools';

import { routes } from './app.routes';
import { sessionInterceptor } from './core/session.interceptor';
import { ShopTitleStrategy } from './core/title.strategy';
import { adminEffects, adminFeature } from './state/admin.state';
import { authEffects, authFeature } from './state/auth.state';
import { cartFeature, cartStorageMetaReducer } from './state/cart.state';
import { checkoutEffects, checkoutFeature } from './state/checkout.state';
import { productEffects, productsFeature } from './state/products.state';
import { siteEffects, siteFeature } from './state/site.state';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
    ),
    { provide: TitleStrategy, useClass: ShopTitleStrategy },
    provideHttpClient(withFetch(), withInterceptors([sessionInterceptor])),
    provideStore(
      {
        [siteFeature.name]: siteFeature.reducer,
        [productsFeature.name]: productsFeature.reducer,
        [cartFeature.name]: cartFeature.reducer,
        [checkoutFeature.name]: checkoutFeature.reducer,
        [authFeature.name]: authFeature.reducer,
        [adminFeature.name]: adminFeature.reducer,
      },
      {
        metaReducers: [cartStorageMetaReducer],
        runtimeChecks: { strictStateImmutability: true, strictActionImmutability: true },
      },
    ),
    provideEffects(siteEffects, productEffects, checkoutEffects, authEffects, adminEffects),
    // Redux DevTools browser extension support while developing.
    isDevMode() ? provideStoreDevtools({ maxAge: 50 }) : [],
  ],
};
