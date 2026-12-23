import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { MoneyPipe } from '../shared/money.pipe';
import { ProductCard } from '../shared/product-card';
import { CartActions, cartFeature, MAX_QTY_PER_LINE } from '../state/cart.state';
import { ProductActions, productsFeature } from '../state/products.state';
import { siteFeature } from '../state/site.state';

@Component({
  selector: 'app-product-page',
  imports: [RouterLink, MoneyPipe, ProductCard],
  template: `
    <div class="container page">
      <nav class="crumbs" aria-label="Breadcrumb">
        <a routerLink="/shop">Shop</a>
        @if (product(); as p) {
          <span>/</span><a routerLink="/shop" [queryParams]="{ category: p.category }">{{ categoryName() }}</a>
          <span>/</span><span class="current">{{ p.name }}</span>
        }
      </nav>

      @if (product(); as p) {
        <div class="layout">
          <!-- Gallery -->
          <div class="gallery">
            <div class="main-img">
              <img [src]="p.images.at(imageIndex()) ?? p.images[0]" [alt]="p.name" width="800" height="800" />
            </div>
            @if (p.images.length > 1) {
              <div class="thumbs">
                @for (img of p.images; track img; let i = $index) {
                  <button type="button" class="thumb" [class.active]="i === imageIndex()" (click)="imageIndex.set(i)" [attr.aria-label]="'Show photo ' + (i + 1)">
                    <img [src]="img" alt="" loading="lazy" />
                  </button>
                }
              </div>
            }
          </div>

          <!-- Details -->
          <div class="details">
            <h1>{{ p.name }}</h1>
            <p class="price">{{ p.price | money }}</p>

            @if (p.stock === 0) {
              <span class="pill">Sold out</span>
            } @else if (p.stock <= 3) {
              <span class="pill warn">Only {{ p.stock }} left</span>
            } @else {
              <span class="pill ok">In stock</span>
            }

            @if (p.stock > 0) {
              @if (p.sizes.length) {
                <fieldset class="sizes">
                  <legend>Size</legend>
                  <div class="size-list">
                    @for (s of p.sizes; track s) {
                      <button type="button" class="size" [class.active]="size() === s" (click)="size.set(s); sizeError.set(false)">{{ s }}</button>
                    }
                  </div>
                  @if (sizeError()) {
                    <span class="error">Please choose a size</span>
                  }
                </fieldset>
              }

              <div class="buy">
                <div class="qty" role="group" aria-label="Quantity">
                  <button type="button" (click)="qty.set(qty() - 1)" [disabled]="qty() <= 1" aria-label="Decrease">−</button>
                  <span aria-live="polite">{{ qty() }}</span>
                  <button type="button" (click)="qty.set(qty() + 1)" [disabled]="qty() >= maxQty()" aria-label="Increase">+</button>
                </div>
                <button type="button" class="btn btn-primary add" (click)="addToCart()" [disabled]="maxQty() === 0">
                  {{ maxQty() === 0 ? 'All in your cart' : 'Add to cart' }}
                </button>
              </div>

              @if (added()) {
                <div class="added alert">
                  Added to your cart. <a routerLink="/cart">View cart &amp; check out →</a>
                </div>
              }
            }

            <div class="description">
              @for (para of paragraphs(); track $index) {
                <p>{{ para }}</p>
              }
            </div>

            <div class="pickup">
              <strong>Pick-up only</strong>
              <span class="muted">{{ site()?.pickupNote }}</span>
            </div>
          </div>
        </div>

        @if (related().length) {
          <section class="related">
            <h2>You might also like</h2>
            <div class="grid">
              @for (r of related(); track r._id) {
                <app-product-card [product]="r" />
              }
            </div>
          </section>
        }
      } @else if (notFound()) {
        <div class="empty">
          <h1>We couldn't find that product</h1>
          <p class="muted">It may have sold out or been removed.</p>
          <a routerLink="/shop" class="btn btn-primary">Back to the shop</a>
        </div>
      } @else {
        <div class="layout">
          <div class="skeleton" style="aspect-ratio: 1"></div>
          <div><div class="skeleton" style="height: 40px; width: 70%"></div></div>
        </div>
      }
    </div>
  `,
  styles: `
    .page {
      padding-top: 24px;
      padding-bottom: 64px;
    }
    .crumbs {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 0.86rem;
      color: var(--muted);
      margin-bottom: 20px;
    }
    .crumbs a {
      color: var(--muted);
    }
    .crumbs .current {
      color: var(--ink);
    }
    .layout {
      display: grid;
      gap: 28px;
    }
    @media (min-width: 900px) {
      .layout {
        grid-template-columns: 1.1fr 1fr;
        gap: 56px;
        align-items: start;
      }
      .gallery {
        position: sticky;
        top: calc(var(--header-h) + 20px);
      }
    }
    .main-img {
      aspect-ratio: 1;
      border-radius: var(--radius-lg);
      overflow: hidden;
      background: #ece6da;
      box-shadow: var(--shadow);
    }
    .main-img img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      animation: fade 0.35s var(--ease);
    }
    @keyframes fade {
      from {
        opacity: 0.4;
      }
    }
    .thumbs {
      display: flex;
      gap: 10px;
      margin-top: 12px;
    }
    .thumb {
      width: 76px;
      height: 76px;
      padding: 0;
      border-radius: var(--radius-sm);
      overflow: hidden;
      border: 2px solid transparent;
      cursor: pointer;
      background: none;
      opacity: 0.7;
      transition: all 0.2s;
    }
    .thumb.active,
    .thumb:hover {
      border-color: var(--blue-700);
      opacity: 1;
    }
    .thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .price {
      font-size: 1.5rem;
      font-weight: 600;
      color: var(--blue-700);
      margin-bottom: 10px;
    }
    .sizes {
      border: 0;
      padding: 0;
      margin: 24px 0 0;
    }
    legend {
      font-weight: 600;
      font-size: 0.9rem;
      margin-bottom: 10px;
    }
    .size-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .size {
      min-width: 52px;
      height: 44px;
      padding: 0 14px;
      border-radius: var(--radius-sm);
      border: 1.5px solid var(--line);
      background: var(--surface);
      font: 600 0.9rem var(--font-body);
      cursor: pointer;
      transition: all 0.15s;
    }
    .size:hover {
      border-color: var(--blue-500);
    }
    .size.active {
      background: var(--blue-900);
      color: #fff;
      border-color: var(--blue-900);
    }
    .error {
      display: block;
      color: var(--red);
      font-size: 0.85rem;
      margin-top: 8px;
    }
    .buy {
      display: flex;
      gap: 12px;
      margin-top: 24px;
    }
    .qty {
      display: flex;
      align-items: center;
      border: 1.5px solid var(--line);
      border-radius: 999px;
      background: var(--surface);
    }
    .qty button {
      width: 44px;
      height: 44px;
      border: 0;
      background: none;
      font-size: 1.2rem;
      cursor: pointer;
      border-radius: 50%;
    }
    .qty button:disabled {
      opacity: 0.3;
      cursor: default;
    }
    .qty span {
      min-width: 28px;
      text-align: center;
      font-weight: 600;
    }
    .add {
      flex: 1;
    }
    .added {
      margin-top: 14px;
      animation: fade 0.3s;
    }
    .description {
      margin-top: 32px;
      padding-top: 24px;
      border-top: 1px solid var(--line);
      color: #39414f;
    }
    .pickup {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding: 16px;
      border-radius: var(--radius);
      background: var(--blue-100);
      font-size: 0.92rem;
    }
    .related {
      margin-top: 72px;
    }
    .grid {
      display: grid;
      gap: 20px 16px;
      grid-template-columns: repeat(2, 1fr);
    }
    @media (min-width: 900px) {
      .grid {
        grid-template-columns: repeat(4, 1fr);
        gap: 24px;
      }
    }
    .empty {
      text-align: center;
      padding: 80px 0;
    }
  `,
})
export class ProductPage {
  /** Bound from the :slug route parameter. */
  slug = input.required<string>();

  private store = inject(Store);
  private titleService = inject(Title);
  site = this.store.selectSignal(siteFeature.selectSite);
  private all = this.store.selectSignal(productsFeature.selectAll);
  private detailError = this.store.selectSignal(productsFeature.selectDetailError);
  private loadingDetail = this.store.selectSignal(productsFeature.selectDetailLoading);
  private cartItems = this.store.selectSignal(cartFeature.selectItems);
  private relatedMap = this.store.selectSignal(productsFeature.selectRelated);
  private entities = this.store.selectSignal(productsFeature.selectEntities);

  product = computed(() => this.all().find((p) => p.slug === this.slug()) ?? null);
  related = computed(() =>
    (this.relatedMap()[this.slug()] ?? []).map((id) => this.entities()[id]).filter((p) => !!p),
  );
  notFound = computed(() => !this.product() && !this.loadingDetail() && !!this.detailError());
  categoryName = computed(
    () => this.site()?.categories.find((c) => c.slug === this.product()?.category)?.name ?? 'Category',
  );
  paragraphs = computed(() => (this.product()?.description ?? '').split(/\n\s*\n/).filter(Boolean));

  imageIndex = signal(0);
  size = signal('');
  sizeError = signal(false);
  qty = signal(1);
  added = signal(false);

  /** How many more can be added, given stock and what's already in the cart. */
  maxQty = computed(() => {
    const p = this.product();
    if (!p) return 0;
    const inCart = this.cartItems()
      .filter((i) => i.productId === p._id)
      .reduce((n, i) => n + i.quantity, 0);
    return Math.max(0, Math.min(p.stock, MAX_QTY_PER_LINE) - inCart);
  });

  constructor() {
    // Load fresh details + related items whenever the slug changes, and reset the selections.
    effect(() => {
      const slug = this.slug();
      untracked(() => {
        this.imageIndex.set(0);
        this.size.set('');
        this.qty.set(1);
        this.added.set(false);
        this.sizeError.set(false);
        this.store.dispatch(ProductActions.loadOne({ slug }));
      });
    });
    effect(() => {
      const p = this.product();
      if (p) this.titleService.setTitle(`${p.name} | ${this.site()?.name ?? ''}`);
    });
    // Keep quantity within what's allowed.
    effect(() => {
      const max = this.maxQty();
      if (untracked(this.qty) > Math.max(1, max)) this.qty.set(Math.max(1, max));
    });
  }

  addToCart() {
    const p = this.product();
    if (!p) return;
    if (p.sizes.length && !this.size()) {
      this.sizeError.set(true);
      return;
    }
    this.store.dispatch(
      CartActions.add({
        item: {
          productId: p._id,
          slug: p.slug,
          name: p.name,
          price: p.price,
          image: p.images[0] ?? '',
          size: this.size(),
          quantity: this.qty(),
          stock: p.stock,
        },
      }),
    );
    this.added.set(true);
    this.qty.set(1);
  }
}
