import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ProductCard } from '../shared/product-card';
import { productsFeature } from '../state/products.state';
import { siteFeature } from '../state/site.state';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, ProductCard],
  template: `
    <!-- Hero -->
    <section class="hero">
      <div class="hero-bg" aria-hidden="true"></div>
      <div class="container hero-inner">
        <span class="eyebrow light">Handmade with sunlight</span>
        <h1>{{ site()?.name ?? 'Sun & Fern Print Co.' }}</h1>
        <p class="lead">{{ site()?.tagline }}</p>
        <div class="cta">
          <a routerLink="/shop" class="btn btn-sun">Shop the collection</a>
          <a routerLink="/" fragment="visit" class="btn btn-outline light">Visit the shop</a>
        </div>
      </div>
    </section>

    <!-- Featured -->
    <section class="section">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Featured</span>
            <h2>Fresh out of the sun</h2>
          </div>
          <a routerLink="/shop" class="btn btn-ghost">View all →</a>
        </div>
        <div class="grid">
          @for (p of featured(); track p._id) {
            <app-product-card [product]="p" />
          } @empty {
            @for (i of [1, 2, 3, 4]; track i) {
              <div class="skeleton" style="aspect-ratio: 1"></div>
            }
          }
        </div>
      </div>
    </section>

    <!-- Categories -->
    <section class="section tint">
      <div class="container">
        <span class="eyebrow">Browse</span>
        <h2>Shop by category</h2>
        <div class="cats">
          @for (c of categoryTiles(); track c.slug) {
            <a class="cat" routerLink="/shop" [queryParams]="{ category: c.slug }">
              @if (c.image) {
                <img [src]="c.image" alt="" loading="lazy" />
              }
              <span class="cat-label">
                <strong>{{ c.name }}</strong>
                <small>{{ c.count }} items</small>
              </span>
            </a>
          }
        </div>
      </div>
    </section>

    <!-- About / process -->
    <section class="section" id="about">
      <div class="container about">
        <div>
          <span class="eyebrow">Our process</span>
          <h2>Printed by the sun</h2>
          <p class="muted">{{ site()?.about }}</p>
        </div>
        <ol class="steps">
          <li><span>1</span><div><strong>Gather</strong><p>Ferns, wildflowers and leaves are picked and pressed.</p></div></li>
          <li><span>2</span><div><strong>Arrange &amp; expose</strong><p>Each plant is laid by hand, then the piece sits in full sun.</p></div></li>
          <li><span>3</span><div><strong>Rinse &amp; reveal</strong><p>A rinse in water reveals a crisp, one-of-a-kind print.</p></div></li>
        </ol>
      </div>
    </section>

    <!-- Visit -->
    @if (site(); as s) {
      <section class="section tint" id="visit">
        <div class="container visit">
          <div class="visit-card card">
            <span class="eyebrow">Visit us</span>
            <h2>Come say hello</h2>
            <p class="address">
              {{ s.address.line1 }}<br />
              @if (s.address.line2) {
                {{ s.address.line2 }}<br />
              }
              {{ s.address.city }}{{ s.address.city && (s.address.state || s.address.zip) ? ',' : '' }} {{ s.address.state }} {{ s.address.zip }}
            </p>
            <p>
              @if (s.phone) {
                <a [href]="'tel:' + s.phone">{{ s.phone }}</a><br />
              }
              @if (s.email) {
                <a [href]="'mailto:' + s.email">{{ s.email }}</a>
              }
            </p>
            <a class="btn btn-primary" [href]="directionsUrl()" target="_blank" rel="noopener noreferrer">Get directions</a>
          </div>
          <div class="hours card">
            <h3>Shop hours</h3>
            <ul>
              @for (h of s.hours; track h.day) {
                <li [class.today]="h.day === today">
                  <span>{{ h.day }} @if (h.day === today) {<em class="pill ok">Today</em>}</span>
                  <span>{{ h.open ? h.open + ' – ' + h.close : 'Closed' }}</span>
                </li>
              }
            </ul>
            <p class="muted small">{{ s.pickupNote }}</p>
          </div>
        </div>
      </section>
    }
  `,
  styles: `
    .hero {
      position: relative;
      color: #fff;
      overflow: hidden;
      background: var(--blue-950);
    }
    .hero-bg {
      position: absolute;
      inset: 0;
      background:
        linear-gradient(100deg, rgb(15 37 71 / 92%) 0%, rgb(15 37 71 / 70%) 45%, rgb(15 37 71 / 15%) 100%),
        url('/media/site/hero.svg') center / cover no-repeat;
      transform: scale(1.03);
    }
    .hero-inner {
      position: relative;
      padding-top: 96px;
      padding-bottom: 104px;
      max-width: var(--container);
    }
    .hero h1 {
      color: #fff;
      max-width: 12ch;
      font-size: clamp(2.6rem, 8vw, 4.6rem);
    }
    .lead {
      font-size: clamp(1.05rem, 2.2vw, 1.3rem);
      max-width: 34ch;
      color: #dbe5f3;
    }
    .eyebrow.light {
      color: var(--sun);
    }
    .cta {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 28px;
    }
    .btn-outline.light {
      color: #fff;
    }
    .btn-outline.light:hover {
      background: rgb(255 255 255 / 12%);
    }
    @media (min-width: 900px) {
      .hero-inner {
        padding-top: 140px;
        padding-bottom: 150px;
      }
    }

    .section-head {
      display: flex;
      justify-content: space-between;
      align-items: end;
      gap: 16px;
      margin-bottom: 24px;
    }
    .grid {
      display: grid;
      gap: 20px;
      grid-template-columns: repeat(2, 1fr);
    }
    @media (min-width: 900px) {
      .grid {
        grid-template-columns: repeat(3, 1fr);
        gap: 28px;
      }
    }
    .tint {
      background: #efe9dd;
    }

    .cats {
      display: grid;
      gap: 16px;
      grid-template-columns: repeat(2, 1fr);
      margin-top: 24px;
    }
    @media (min-width: 900px) {
      .cats {
        grid-template-columns: repeat(4, 1fr);
        gap: 20px;
      }
    }
    .cat {
      position: relative;
      aspect-ratio: 4 / 5;
      border-radius: var(--radius-lg);
      overflow: hidden;
      background: var(--blue-900);
      color: #fff;
      text-decoration: none;
      box-shadow: var(--shadow-sm);
      transition:
        transform 0.3s var(--ease),
        box-shadow 0.3s;
    }
    .cat:hover {
      transform: translateY(-4px);
      box-shadow: var(--shadow-lg);
    }
    .cat img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition: transform 0.6s var(--ease);
    }
    .cat:hover img {
      transform: scale(1.06);
    }
    .cat-label {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      padding: 40px 16px 16px;
      background: linear-gradient(transparent, rgb(15 37 71 / 85%));
      display: flex;
      flex-direction: column;
    }
    .cat-label strong {
      font-family: var(--font-display);
      font-size: 1.2rem;
    }
    .cat-label small {
      opacity: 0.8;
    }

    .about {
      display: grid;
      gap: 32px;
    }
    @media (min-width: 900px) {
      .about {
        grid-template-columns: 1fr 1fr;
        gap: 64px;
        align-items: center;
      }
    }
    .steps {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 14px;
    }
    .steps li {
      display: flex;
      gap: 16px;
      padding: 18px;
      background: var(--surface);
      border-radius: var(--radius);
      box-shadow: var(--shadow-sm);
    }
    .steps span {
      flex: none;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: var(--blue-100);
      color: var(--blue-900);
      font-weight: 700;
    }
    .steps p {
      margin: 2px 0 0;
      color: var(--muted);
      font-size: 0.93rem;
    }

    .visit {
      display: grid;
      gap: 20px;
    }
    @media (min-width: 900px) {
      .visit {
        grid-template-columns: 1fr 1fr;
        gap: 28px;
      }
    }
    .visit-card,
    .hours {
      padding: 28px;
    }
    .address {
      font-size: 1.1rem;
    }
    .hours ul {
      list-style: none;
      padding: 0;
      margin: 0 0 16px;
    }
    .hours li {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 12px;
      border-radius: var(--radius-sm);
    }
    .hours li:nth-child(odd) {
      background: #faf7f1;
    }
    .hours li.today {
      background: var(--blue-100);
      font-weight: 600;
    }
    .hours em {
      font-style: normal;
      margin-left: 6px;
    }
    .small {
      font-size: 0.85rem;
    }
  `,
})
export class HomePage {
  private store = inject(Store);
  site = this.store.selectSignal(siteFeature.selectSite);
  featured = this.store.selectSignal(productsFeature.selectFeatured);
  private all = this.store.selectSignal(productsFeature.selectAll);
  today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

  categoryTiles = computed(() =>
    (this.site()?.categories ?? []).map((c) => {
      const items = this.all().filter((p) => p.category === c.slug);
      return { ...c, count: items.length, image: items.find((p) => p.featured)?.images[0] ?? items[0]?.images[0] };
    }),
  );

  directionsUrl = computed(() => {
    const a = this.site()?.address;
    if (!a) return '#';
    const q = `${a.line1}, ${a.city}, ${a.state} ${a.zip}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  });
}
