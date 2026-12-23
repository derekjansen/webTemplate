import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import type { Product } from '../core/models';
import { MoneyPipe } from '../shared/money.pipe';
import { AdminActions, adminFeature } from '../state/admin.state';
import { siteFeature } from '../state/site.state';

@Component({
  selector: 'app-products-page',
  imports: [RouterLink, MoneyPipe],
  template: `
    <header class="head">
      <h1>Products</h1>
      <a routerLink="/admin/products/new" class="btn btn-primary">+ Add product</a>
    </header>

    <div class="filters">
      <input class="input" type="search" placeholder="Search products" [value]="query()" (input)="query.set($any($event.target).value)" />
      <select class="select" [value]="category()" (change)="category.set($any($event.target).value)">
        <option value="">All categories</option>
        @for (c of categories(); track c.slug) {
          <option [value]="c.slug">{{ c.name }}</option>
        }
      </select>
    </div>

    <p class="muted small">{{ filtered().length }} products · Click the stock number to change it quickly.</p>

    <div class="card list-card">
      <table class="table">
        <thead>
          <tr><th></th><th>Name</th><th class="hide-sm">Category</th><th>Price</th><th>Stock</th><th>Visible</th></tr>
        </thead>
        <tbody>
          @for (p of filtered(); track p._id) {
            <tr [class.inactive]="!p.active">
              <td class="img"><img [src]="p.images[0]" alt="" /></td>
              <td>
                <a [routerLink]="['/admin/products', p._id]" class="name">{{ p.name }}</a>
                @if (p.featured) {
                  <span class="pill feat">Featured</span>
                }
              </td>
              <td class="hide-sm muted">{{ categoryName(p.category) }}</td>
              <td>{{ p.price | money }}</td>
              <td>
                <input
                  class="stock"
                  type="number"
                  min="0"
                  [value]="p.stock"
                  [class.zero]="p.stock === 0"
                  (change)="setStock(p, $any($event.target).valueAsNumber)"
                  [attr.aria-label]="'Stock for ' + p.name"
                />
              </td>
              <td>
                <label class="switch">
                  <input type="checkbox" [checked]="p.active" (change)="toggleActive(p)" [attr.aria-label]="'Show ' + p.name + ' in shop'" />
                  <span></span>
                </label>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="empty muted">{{ loading() ? 'Loading…' : 'No products found.' }}</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
    }
    .head h1 {
      margin: 0;
      font-size: 1.9rem;
    }
    .filters {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-bottom: 8px;
    }
    .filters .input {
      flex: 1 1 220px;
    }
    .filters .select {
      flex: 0 1 200px;
    }
    .small {
      font-size: 0.85rem;
    }
    .list-card {
      overflow-x: auto;
    }
    .table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.92rem;
    }
    th {
      text-align: left;
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--muted);
      padding: 14px 12px;
      border-bottom: 1px solid var(--line);
    }
    td {
      padding: 10px 12px;
      border-bottom: 1px solid #f0ece4;
      vertical-align: middle;
    }
    .img img {
      width: 48px;
      height: 48px;
      border-radius: 8px;
      object-fit: cover;
    }
    .name {
      font-weight: 600;
      color: var(--ink);
      text-decoration: none;
      margin-right: 6px;
    }
    .name:hover {
      text-decoration: underline;
    }
    .feat {
      font-size: 0.7rem;
    }
    .inactive td {
      opacity: 0.55;
    }
    .stock {
      width: 72px;
      height: 36px;
      padding: 0 8px;
      border: 1.5px solid var(--line);
      border-radius: 8px;
      font: inherit;
    }
    .stock.zero {
      border-color: var(--red);
      color: var(--red);
    }
    .switch {
      position: relative;
      display: inline-block;
      width: 44px;
      height: 26px;
    }
    .switch input {
      opacity: 0;
      width: 0;
      height: 0;
    }
    .switch span {
      position: absolute;
      inset: 0;
      border-radius: 999px;
      background: #cfc9bd;
      cursor: pointer;
      transition: background 0.2s;
    }
    .switch span::before {
      content: '';
      position: absolute;
      top: 3px;
      left: 3px;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background: #fff;
      box-shadow: var(--shadow-sm);
      transition: transform 0.2s var(--ease);
    }
    .switch input:checked + span {
      background: var(--green);
    }
    .switch input:checked + span::before {
      transform: translateX(18px);
    }
    .switch input:focus-visible + span {
      outline: 3px solid var(--sun);
    }
    .empty {
      text-align: center;
      padding: 40px;
    }
    @media (max-width: 700px) {
      .hide-sm {
        display: none;
      }
    }
  `,
})
export class ProductsPage {
  private store = inject(Store);
  products = this.store.selectSignal(adminFeature.selectProducts);
  loading = this.store.selectSignal(adminFeature.selectProductsLoading);
  private site = this.store.selectSignal(siteFeature.selectSite);
  categories = computed(() => this.site()?.categories ?? []);
  query = signal('');
  category = signal('');

  filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const c = this.category();
    return this.products().filter((p) => (!c || p.category === c) && (!q || p.name.toLowerCase().includes(q)));
  });

  constructor() {
    this.store.dispatch(AdminActions.loadProducts());
  }

  categoryName(slug: string) {
    return this.categories().find((c) => c.slug === slug)?.name ?? slug;
  }

  setStock(p: Product, value: number) {
    if (!Number.isInteger(value) || value < 0) return;
    this.store.dispatch(AdminActions.saveProduct({ id: p._id, data: { stock: value }, stay: true }));
  }

  toggleActive(p: Product) {
    this.store.dispatch(AdminActions.saveProduct({ id: p._id, data: { active: !p.active }, stay: true }));
  }
}
