import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductActions } from './state/products.state';
import { SiteActions } from './state/site.state';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
export class App {
  constructor() {
    const store = inject(Store);
    store.dispatch(SiteActions.load());
    store.dispatch(ProductActions.loadAll());
  }
}
