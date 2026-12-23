import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { MoneyPipe } from '../shared/money.pipe';
import { checkoutFeature } from '../state/checkout.state';
import { siteFeature } from '../state/site.state';

@Component({
  selector: 'app-confirmation-page',
  imports: [RouterLink, MoneyPipe],
  template: `
    <section class="section">
      <div class="container narrow">
        <div class="card box">
          <div class="check" aria-hidden="true">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          </div>
          <span class="eyebrow">Order request received</span>
          <h1>Thank you{{ order() ? ', ' + firstName() : '' }}!</h1>
          <p class="lead">
            Your order number is <strong>{{ orderNumber() }}</strong>.
            @if (order(); as o) {
              We sent a confirmation to <strong>{{ o.customer.email }}</strong>.
            }
          </p>

          @if (order(); as o) {
            <ul class="items">
              @for (i of o.items; track $index) {
                <li>
                  <img [src]="i.image" alt="" />
                  <span>{{ i.quantity }} × {{ i.name }} @if (i.size) {<small class="muted">({{ i.size }})</small>}</span>
                  <span>{{ i.price * i.quantity | money }}</span>
                </li>
              }
              <li class="total"><span></span><span>Total due at pick-up</span><strong>{{ o.total | money }}</strong></li>
            </ul>
          }

          <div class="next">
            <h3>What happens next?</h3>
            <ol>
              <li>We'll review your order and contact you to confirm it and arrange payment.</li>
              <li>We'll let you know when it's ready.</li>
              <li>Pick it up at {{ address() }}.</li>
            </ol>
          </div>

          <a routerLink="/shop" class="btn btn-primary">Continue shopping</a>
        </div>
      </div>
    </section>
  `,
  styles: `
    .narrow {
      max-width: 720px;
    }
    .box {
      padding: 32px 24px;
      text-align: center;
    }
    @media (min-width: 600px) {
      .box {
        padding: 48px;
      }
    }
    .check {
      width: 72px;
      height: 72px;
      margin: 0 auto 20px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      background: var(--green-100);
      color: var(--green);
      animation: pop 0.5s var(--ease);
    }
    @keyframes pop {
      from {
        transform: scale(0.3);
        opacity: 0;
      }
    }
    .lead {
      font-size: 1.05rem;
    }
    .items {
      list-style: none;
      padding: 0;
      margin: 28px 0;
      text-align: left;
      border-top: 1px solid var(--line);
    }
    .items li {
      display: grid;
      grid-template-columns: 48px 1fr auto;
      gap: 12px;
      align-items: center;
      padding: 12px 0;
      border-bottom: 1px solid var(--line);
    }
    .items img {
      width: 48px;
      height: 48px;
      border-radius: 8px;
      object-fit: cover;
    }
    .items .total {
      font-size: 1.05rem;
    }
    .next {
      text-align: left;
      background: var(--blue-100);
      border-radius: var(--radius);
      padding: 20px 24px;
      margin-bottom: 28px;
    }
    .next ol {
      margin: 0;
      padding-left: 20px;
    }
    .next li {
      margin: 4px 0;
    }
  `,
})
export class ConfirmationPage {
  orderNumber = input.required<string>();
  private store = inject(Store);
  private last = this.store.selectSignal(checkoutFeature.selectLastOrder);
  private site = this.store.selectSignal(siteFeature.selectSite);
  /** Details are only available right after ordering (not after a page refresh). */
  order = computed(() => (this.last()?.orderNumber === this.orderNumber() ? this.last() : null));
  firstName = computed(() => this.order()?.customer.name.split(' ')[0] ?? '');
  address = computed(() => {
    const a = this.site()?.address;
    return a ? `${a.line1}, ${a.city}` : 'the shop';
  });
}
