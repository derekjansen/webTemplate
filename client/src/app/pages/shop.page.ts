import { Component, computed, inject, input, linkedSignal, OnDestroy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductCard } from '../shared/product-card';
import { productsFeature } from '../state/products.state';
import { siteFeature } from '../state/site.state';
import type { Product } from '../core/models';

const SORTS = [
  { key: 'featured', label: 'Featured' },
  { key: 'newest', label: 'Newest' },
  { key: 'price-asc', label: 'Price: low to high' },
  { key: 'price-desc', label: 'Price: high to low' },
  { key: 'name', label: 'Name (A–Z)' },
] as const;
type SortKey = (typeof SORTS)[number]['key'];

/** Lowercase and strip accents so "Queen Anne's lace" and "queen annes lace" both match. */
const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '');

/**
 * Catalog page. Filtering happens in the browser (the whole catalog is already loaded).
 * Every filter lives in the URL (?category=&q=&sort=&instock=1), so links and the back button work.
 */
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
          <a routerLink="/shop" [queryParams]="{ category: null }" queryParamsHandling="merge" class="chip" [class.active]="!category()">All</a>
          @for (c of categories(); track c.slug) {
            <a routerLink="/shop" [queryParams]="{ category: c.slug }" queryParamsHandling="merge" class="chip" [class.active]="category() === c.slug">{{
              c.name
            }}</a>
          }
        </nav>

        <div class="tools">
          <div class="search">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            <input
              type="search"
              class="input"
              placeholder="Search products"
              aria-label="Search products"
              [value]="searchText()"
              (input)="onSearch($any($event.target).value)"
            />
          </div>
          <select class="input sort" aria-label="Sort by" (change)="setParams({ sort: $any($event.target).value })">
            @for (o of sortOptions; track o.key) {
              <option [value]="o.key" [selected]="o.key === sortKey()">{{ o.label }}</option>
            }
          </select>
          <label class="stock-toggle">
            <input type="checkbox" [checked]="inStockOnly()" (change)="setParams({ instock: $any($event.target).checked ? '1' : null })" />
            In stock only
          </label>
        </div>

        @if (error()) {
          <div class="alert error">{{ error() }}</div>
        } @else if (loading() && products().length === 0) {
          <div class="grid">
            @for (i of [1, 2, 3, 4, 5, 6]; track i) {
              <div class="skeleton" style="aspect-ratio: 1"></div>
            }
          </div>
        } @else {
          <p class="count muted">
            {{ products().length }} {{ products().length === 1 ? 'item' : 'items' }}
            @if (filtering()) {
              · <button type="button" class="link" (click)="clearFilters()">Clear filters</button>
            }
          </p>
          <div class="grid">
            @for (p of products(); track p._id) {
              <app-product-card [product]="p" />
            } @empty {
              <div class="empty">
                @if (filtering()) {
                  <p>Nothing matches{{ searchText() ? ' "' + searchText() + '"' : '' }}.</p>
                  <button type="button" class="btn btn-ghost btn-sm" (click)="clearFilters()">Clear filters</button>
                } @else {
                  <p>No products here yet. Check back soon!</p>
                }
              </div>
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
    .tools {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px 14px;
      margin: 4px 0 8px;
    }
    .search {
      position: relative;
      flex: 1 1 240px;
      max-width: 420px;
    }
    .search svg {
      position: absolute;
      left: 14px;
      top: 50%;
      width: 18px;
      height: 18px;
      transform: translateY(-50%);
      fill: none;
      stroke: var(--muted);
      stroke-width: 2;
      stroke-linecap: round;
      pointer-events: none;
    }
    .search .input {
      padding-left: 42px;
    }
    .sort {
      width: auto;
      flex: 0 1 auto;
    }
    .stock-toggle {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.92rem;
      cursor: pointer;
    }
    .stock-toggle input {
      width: 18px;
      height: 18px;
      accent-color: var(--blue-900);
    }
    .count {
      font-size: 0.88rem;
      margin: 8px 0 16px;
    }
    .link {
      background: none;
      border: 0;
      padding: 0;
      color: var(--blue-700);
      text-decoration: underline;
      cursor: pointer;
      font: inherit;
    }
    .empty {
      grid-column: 1 / -1;
      padding: 24px 0;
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
export class ShopPage implements OnDestroy {
  /** Bound from query parameters. */
  category = input<string>();
  q = input<string>();
  sort = input<string>();
  instock = input<string>();

  private store = inject(Store);
  private router = inject(Router);
  private all = this.store.selectSignal(productsFeature.selectAll);
  loading = this.store.selectSignal(productsFeature.selectLoading);
  error = this.store.selectSignal(productsFeature.selectError);
  private site = this.store.selectSignal(siteFeature.selectSite);
  categories = computed(() => this.site()?.categories ?? []);
  activeCategory = computed(() => this.categories().find((c) => c.slug === this.category()) ?? null);

  readonly sortOptions = SORTS;
  sortKey = computed<SortKey>(() => SORTS.find((o) => o.key === this.sort())?.key ?? 'featured');
  inStockOnly = computed(() => this.instock() === '1');
  /** What's typed in the search box. Follows the URL, but updates instantly while typing. */
  searchText = linkedSignal(() => this.q() ?? '');
  filtering = computed(() => !!this.searchText().trim() || this.inStockOnly() || !!this.category());

  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  products = computed(() => {
    const cat = this.category();
    const terms = normalize(this.searchText()).split(/\s+/).filter(Boolean);
    const catName = (slug: string) => this.categories().find((c) => c.slug === slug)?.name ?? '';
    let list = this.all().filter((p) => {
      if (cat && p.category !== cat) return false;
      if (this.inStockOnly() && p.stock <= 0) return false;
      if (!terms.length) return true;
      const haystack = normalize([p.name, p.description, catName(p.category), p.sizes.join(' ')].join(' '));
      return terms.every((t) => haystack.includes(t));
    });

    const inStockFirst = (a: Product, b: Product) => Number(b.stock > 0) - Number(a.stock > 0);
    const compare: Record<SortKey, (a: Product, b: Product) => number> = {
      featured: (a, b) => inStockFirst(a, b) || Number(b.featured) - Number(a.featured),
      newest: (a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? ''),
      'price-asc': (a, b) => a.price - b.price,
      'price-desc': (a, b) => b.price - a.price,
      name: (a, b) => a.name.localeCompare(b.name),
    };
    list = [...list].sort(compare[this.sortKey()]);
    return list;
  });

  /** Update some query parameters, keeping the rest. null removes one. */
  setParams(params: Record<string, string | null>, replaceUrl = false) {
    if (params['sort'] === 'featured') params['sort'] = null;
    void this.router.navigate([], { queryParams: params, queryParamsHandling: 'merge', replaceUrl });
  }

  onSearch(value: string) {
    this.searchText.set(value);
    clearTimeout(this.searchTimer);
    // Don't add a history entry for every keystroke.
    this.searchTimer = setTimeout(() => this.setParams({ q: value || null }, true), 300);
  }

  clearFilters() {
    clearTimeout(this.searchTimer);
    this.searchText.set('');
    void this.router.navigate([], { queryParams: { sort: this.sort() ?? null } });
  }

  ngOnDestroy() {
    clearTimeout(this.searchTimer);
  }
}
