import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductCard } from '../shared/product-card';
import { productsFeature } from '../state/products.state';
import { siteFeature } from '../state/site.state';

@Component({
  selector: 'app-shop-page',
  imports: [RouterLink, ProductCard],
  template: `
    <section class="section">
      <div class="container">
        <header class="head">
          <span class="eyebrow">Shop</span>
          <h1>{{ activeCategory()?.name ?? 'All products' }}</h1>
          <p class="muted">Everything is printed by hand, so each piece is one of a kind. Order online and pick up in store.</p>
        </header>

        <nav class="chips" aria-label="Categories">
          <a routerLink="/shop" class="chip" [class.active]="!category()">All</a>
          @for (c of categories(); track c.slug) {
            <a routerLink="/shop" [queryParams]="{ category: c.slug }" class="chip" [class.active]="category() === c.slug">{{ c.name }}</a>
          }
        </nav>

        @if (error()) {
          <div class="alert error">{{ error() }}</div>
        } @else if (loading() && products().length === 0) {
          <div class="grid">
            @for (i of [1, 2, 3, 4, 5, 6]; track i) {
              <div class="skeleton" style="aspect-ratio: 1"></div>
            }
          </div>
        } @else {
          <p class="count muted">{{ products().length }} {{ products().length === 1 ? 'item' : 'items' }}</p>
          <div class="grid">
            @for (p of products(); track p._id) {
              <app-product-card [product]="p" />
            } @empty {
              <p>No products here yet. Check back soon!</p>
            }
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .head {
      max-width: 640px;
      margin-bottom: 24px;
    }
    .chips {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 6px;
      margin-bottom: 12px;
      scrollbar-width: none;
    }
    .chip {
      flex: none;
      padding: 9px 18px;
      border-radius: 999px;
      background: var(--surface);
      border: 1.5px solid var(--line);
      color: var(--ink);
      text-decoration: none;
      font-weight: 500;
      font-size: 0.92rem;
      transition: all 0.2s;
    }
    .chip:hover {
      border-color: var(--blue-500);
    }
    .chip.active {
      background: var(--blue-900);
      border-color: var(--blue-900);
      color: #fff;
    }
    .count {
      font-size: 0.88rem;
      margin: 8px 0 16px;
    }
    .grid {
      display: grid;
      gap: 20px 16px;
      grid-template-columns: repeat(2, 1fr);
    }
    @media (min-width: 768px) {
      .grid {
        grid-template-columns: repeat(3, 1fr);
        gap: 32px 24px;
      }
    }
    @media (min-width: 1100px) {
      .grid {
        grid-template-columns: repeat(4, 1fr);
      }
    }
  `,
})
export class ShopPage {
  /** Bound from the ?category= query parameter. */
  category = input<string>();

  private store = inject(Store);
  private all = this.store.selectSignal(productsFeature.selectAll);
  loading = this.store.selectSignal(productsFeature.selectLoading);
  error = this.store.selectSignal(productsFeature.selectError);
  private site = this.store.selectSignal(siteFeature.selectSite);
  categories = computed(() => this.site()?.categories ?? []);
  activeCategory = computed(() => this.categories().find((c) => c.slug === this.category()) ?? null);

  // TODO: sorting and more filters (see TODO.md)
  products = computed(() => {
    const cat = this.category();
    const list = cat ? this.all().filter((p) => p.category === cat) : this.all();
    // In-stock items first, then featured.
    return [...list].sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0) || Number(b.featured) - Number(a.featured));
  });
}
