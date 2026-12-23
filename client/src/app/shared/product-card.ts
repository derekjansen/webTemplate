import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Product } from '../core/models';
import { MoneyPipe } from './money.pipe';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, MoneyPipe],
  template: `
    @let p = product();
    <a class="card-link" [routerLink]="['/shop', p.slug]">
      <div class="media">
        <img [src]="p.images[0]" [alt]="p.name" loading="lazy" width="800" height="800" />
        @if (p.images[1]) {
          <img class="alt" [src]="p.images[1]" alt="" loading="lazy" width="800" height="800" />
        }
        @if (p.stock === 0) {
          <span class="pill tag">Sold out</span>
        } @else if (p.stock <= 3) {
          <span class="pill warn tag">Only {{ p.stock }} left</span>
        }
      </div>
      <div class="info">
        <h3>{{ p.name }}</h3>
        <span class="price">{{ p.price | money }}</span>
      </div>
    </a>
  `,
  styles: `
    .card-link {
      display: block;
      text-decoration: none;
      color: inherit;
    }
    .media {
      position: relative;
      aspect-ratio: 1;
      border-radius: var(--radius);
      overflow: hidden;
      background: #ece6da;
      box-shadow: var(--shadow-sm);
      transition:
        box-shadow 0.3s var(--ease),
        transform 0.3s var(--ease);
    }
    .media img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      transition:
        opacity 0.4s var(--ease),
        transform 0.6s var(--ease);
    }
    .alt {
      opacity: 0;
    }
    .card-link:hover .media {
      box-shadow: var(--shadow);
      transform: translateY(-3px);
    }
    .card-link:hover .media img {
      transform: scale(1.04);
    }
    .card-link:hover .alt {
      opacity: 1;
    }
    .tag {
      position: absolute;
      top: 12px;
      left: 12px;
      background: rgb(255 255 255 / 92%);
      color: var(--ink);
    }
    .tag.warn {
      background: var(--sun-100);
    }
    .info {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      padding: 12px 2px 0;
    }
    h3 {
      font-family: var(--font-body);
      font-size: 0.98rem;
      font-weight: 600;
      color: var(--ink);
      margin: 0;
    }
    .price {
      font-weight: 600;
      color: var(--blue-700);
      white-space: nowrap;
    }
  `,
})
export class ProductCard {
  product = input.required<Product>();
}
