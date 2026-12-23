import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import type { CartItem } from '../core/models';
import { MoneyPipe } from '../shared/money.pipe';
import { CartActions, cartFeature, MAX_QTY_PER_LINE } from '../state/cart.state';
import { siteFeature } from '../state/site.state';

@Component({
  selector: 'app-cart-page',
  imports: [RouterLink, MoneyPipe],
  template: `
    <section class="section">
      <div class="container">
        <h1>Your cart</h1>

        @if (items().length === 0) {
          <div class="empty card">
            <p>Your cart is empty.</p>
            <a routerLink="/shop" class="btn btn-primary">Browse the shop</a>
          </div>
        } @else {
          <div class="layout">
            <ul class="lines">
              @for (item of items(); track item.productId + item.size) {
                <li class="line card">
                  <a [routerLink]="['/shop', item.slug]" class="thumb"><img [src]="item.image" [alt]="item.name" /></a>
                  <div class="meta">
                    <a [routerLink]="['/shop', item.slug]" class="name">{{ item.name }}</a>
                    @if (item.size) {
                      <span class="muted small">Size: {{ item.size }}</span>
                    }
                    <span class="muted small">{{ item.price | money }} each</span>
                    @if (item.stock === 0) {
                      <span class="pill danger">No longer available — please remove</span>
                    } @else if (item.quantity >= item.stock) {
                      <span class="muted small">Max available: {{ item.stock }}</span>
                    }
                  </div>
                  <div class="controls">
                    <div class="qty" role="group" [attr.aria-label]="'Quantity for ' + item.name">
                      <button type="button" (click)="setQty(item, item.quantity - 1)" aria-label="Decrease">−</button>
                      <span>{{ item.quantity }}</span>
                      <button type="button" (click)="setQty(item, item.quantity + 1)" [disabled]="item.quantity >= maxFor(item)" aria-label="Increase">+</button>
                    </div>
                    <strong>{{ item.price * item.quantity | money }}</strong>
                    <button type="button" class="remove" (click)="remove(item)">Remove</button>
                  </div>
                </li>
              }
            </ul>

            <aside class="summary card">
              <h3>Summary</h3>
              <div class="row"><span>Subtotal ({{ count() }} items)</span><strong>{{ subtotal() | money }}</strong></div>
              <div class="row muted"><span>Pick-up</span><span>Free</span></div>
              <div class="row total"><span>Total</span><strong>{{ subtotal() | money }}</strong></div>
              <p class="note">{{ site()?.paymentNote }}</p>
              <a routerLink="/checkout" class="btn btn-primary btn-block" [class.disabled]="hasUnavailable()" [attr.aria-disabled]="hasUnavailable()">
                Continue to checkout
              </a>
              @if (hasUnavailable()) {
                <p class="error small">Remove unavailable items to continue.</p>
              }
              <a routerLink="/shop" class="btn btn-ghost btn-block">Keep shopping</a>
            </aside>
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .empty {
      padding: 40px;
      text-align: center;
    }
    .layout {
      display: grid;
      gap: 24px;
    }
    @media (min-width: 900px) {
      .layout {
        grid-template-columns: 1fr 360px;
        align-items: start;
      }
      .summary {
        position: sticky;
        top: calc(var(--header-h) + 20px);
      }
    }
    .lines {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 12px;
    }
    .line {
      display: grid;
      grid-template-columns: 88px 1fr;
      gap: 14px;
      padding: 14px;
    }
    .thumb img {
      width: 88px;
      height: 88px;
      border-radius: var(--radius-sm);
      object-fit: cover;
    }
    .meta {
      display: flex;
      flex-direction: column;
      gap: 2px;
      min-width: 0;
    }
    .name {
      font-weight: 600;
      color: var(--ink);
      text-decoration: none;
    }
    .small {
      font-size: 0.85rem;
    }
    .meta .pill {
      align-self: start;
      margin-top: 4px;
      white-space: normal;
    }
    .controls {
      grid-column: 1 / -1;
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .controls strong {
      margin-left: auto;
    }
    @media (min-width: 600px) {
      .line {
        grid-template-columns: 88px 1fr auto;
        align-items: center;
      }
      .controls {
        grid-column: auto;
      }
    }
    .qty {
      display: flex;
      align-items: center;
      border: 1.5px solid var(--line);
      border-radius: 999px;
    }
    .qty button {
      width: 36px;
      height: 36px;
      border: 0;
      background: none;
      font-size: 1.1rem;
      cursor: pointer;
    }
    .qty button:disabled {
      opacity: 0.3;
    }
    .qty span {
      min-width: 24px;
      text-align: center;
      font-weight: 600;
    }
    .remove {
      border: 0;
      background: none;
      color: var(--muted);
      text-decoration: underline;
      cursor: pointer;
      font: inherit;
      font-size: 0.85rem;
    }
    .summary {
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .row {
      display: flex;
      justify-content: space-between;
    }
    .total {
      border-top: 1px solid var(--line);
      padding-top: 12px;
      font-size: 1.15rem;
    }
    .note {
      font-size: 0.85rem;
      color: var(--muted);
      background: var(--sun-100);
      padding: 12px;
      border-radius: var(--radius-sm);
      margin: 6px 0;
    }
    .disabled {
      pointer-events: none;
      opacity: 0.5;
    }
    .error {
      color: var(--red);
      margin: 0;
    }
  `,
})
export class CartPage {
  private store = inject(Store);
  items = this.store.selectSignal(cartFeature.selectItems);
  count = this.store.selectSignal(cartFeature.selectCount);
  subtotal = this.store.selectSignal(cartFeature.selectSubtotal);
  site = this.store.selectSignal(siteFeature.selectSite);
  hasUnavailable = computed(() => this.items().some((i) => i.stock === 0));

  maxFor = (item: CartItem) => Math.min(item.stock, MAX_QTY_PER_LINE);

  setQty(item: CartItem, quantity: number) {
    this.store.dispatch(CartActions.setQuantity({ productId: item.productId, size: item.size, quantity }));
  }
  remove(item: CartItem) {
    this.store.dispatch(CartActions.remove({ productId: item.productId, size: item.size }));
  }
}
