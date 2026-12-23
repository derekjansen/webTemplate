import { Component, computed, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { MoneyPipe } from '../shared/money.pipe';
import { cartFeature } from '../state/cart.state';
import { CheckoutActions, checkoutFeature } from '../state/checkout.state';
import { siteFeature } from '../state/site.state';

@Component({
  selector: 'app-checkout-page',
  imports: [ReactiveFormsModule, RouterLink, MoneyPipe],
  template: `
    <section class="section">
      <div class="container">
        <a routerLink="/cart" class="back">← Back to cart</a>
        <h1>Checkout</h1>

        @if (items().length === 0) {
          <div class="card empty">
            <p>Your cart is empty.</p>
            <a routerLink="/shop" class="btn btn-primary">Browse the shop</a>
          </div>
        } @else {
        <div class="layout">
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="card form">
            <h3>Your details</h3>
            <p class="muted small">We'll use these to confirm your order and let you know when it's ready.</p>

            <div class="field">
              <label for="name">Full name</label>
              <input id="name" class="input" formControlName="name" autocomplete="name" [class.invalid]="showError('name')" />
              @if (showError('name')) {
                <span class="error">{{ fieldErrors()['customer.name'] ?? 'Please enter your name' }}</span>
              }
            </div>
            <div class="two">
              <div class="field">
                <label for="email">Email</label>
                <input id="email" type="email" class="input" formControlName="email" autocomplete="email" [class.invalid]="showError('email')" />
                @if (showError('email')) {
                  <span class="error">{{ fieldErrors()['customer.email'] ?? 'Please enter a valid email' }}</span>
                }
              </div>
              <div class="field">
                <label for="phone">Phone <span class="muted">(optional)</span></label>
                <input id="phone" type="tel" class="input" formControlName="phone" autocomplete="tel" [class.invalid]="showError('phone')" />
                @if (showError('phone')) {
                  <span class="error">{{ fieldErrors()['customer.phone'] ?? 'Please enter a valid phone number' }}</span>
                }
              </div>
            </div>
            <div class="field">
              <label for="notes">Notes for us <span class="muted">(optional)</span></label>
              <textarea id="notes" class="textarea" formControlName="notes" maxlength="1000" placeholder="Gift wrapping, pick-up timing, questions…"></textarea>
            </div>

            <!-- Honeypot: hidden from people, bots tend to fill it in. -->
            <div class="hp" aria-hidden="true">
              <label for="website">Website</label>
              <input id="website" formControlName="website" tabindex="-1" autocomplete="off" />
            </div>

            <div class="pickup">
              <strong>Pick-up at the shop</strong>
              <span>{{ address() }}</span>
              <span class="muted small">{{ site()?.pickupNote }}</span>
            </div>

            @if (error()) {
              <div class="alert error" role="alert">{{ error() }}</div>
            }

            <button type="submit" class="btn btn-primary btn-block submit" [disabled]="submitting() || items().length === 0">
              {{ submitting() ? 'Sending…' : 'Submit order request' }}
            </button>
            <p class="muted small center">{{ site()?.paymentNote }}</p>
          </form>

          <aside class="card summary">
            <h3>Order summary</h3>
            <ul>
              @for (item of items(); track item.productId + item.size) {
                <li>
                  <span class="thumb"><img [src]="item.image" alt="" /><em>{{ item.quantity }}</em></span>
                  <span class="name">{{ item.name }} @if (item.size) {<small class="muted">Size {{ item.size }}</small>}</span>
                  <span>{{ item.price * item.quantity | money }}</span>
                </li>
              }
            </ul>
            <div class="row"><span>Subtotal</span><span>{{ subtotal() | money }}</span></div>
            <div class="row muted"><span>Pick-up</span><span>Free</span></div>
            <div class="row total"><span>Total due at pick-up</span><strong>{{ subtotal() | money }}</strong></div>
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
    .back {
      display: inline-block;
      margin-bottom: 12px;
      font-size: 0.9rem;
      text-decoration: none;
    }
    .layout {
      display: grid;
      gap: 24px;
    }
    @media (min-width: 900px) {
      .layout {
        grid-template-columns: 1fr 380px;
        align-items: start;
      }
      .summary {
        position: sticky;
        top: calc(var(--header-h) + 20px);
      }
    }
    .form,
    .summary {
      padding: 24px;
    }
    @media (min-width: 600px) {
      .form {
        padding: 32px;
      }
      .two {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
      }
    }
    .small {
      font-size: 0.85rem;
    }
    .center {
      text-align: center;
      margin-top: 12px;
    }
    .hp {
      position: absolute;
      left: -10000px;
      width: 1px;
      height: 1px;
      overflow: hidden;
    }
    .pickup {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 16px;
      margin-bottom: 16px;
      border-radius: var(--radius);
      background: var(--blue-100);
    }
    .submit {
      margin-top: 16px;
      min-height: 52px;
      font-size: 1rem;
    }
    .summary ul {
      list-style: none;
      padding: 0;
      margin: 0 0 16px;
      display: grid;
      gap: 12px;
    }
    .summary li {
      display: grid;
      grid-template-columns: 56px 1fr auto;
      gap: 12px;
      align-items: center;
      font-size: 0.92rem;
    }
    .thumb {
      position: relative;
    }
    .thumb img {
      width: 56px;
      height: 56px;
      border-radius: var(--radius-sm);
      object-fit: cover;
    }
    .thumb em {
      position: absolute;
      top: -6px;
      right: -6px;
      min-width: 20px;
      height: 20px;
      border-radius: 999px;
      background: var(--blue-900);
      color: #fff;
      font-size: 0.72rem;
      font-style: normal;
      display: grid;
      place-items: center;
    }
    .name {
      display: flex;
      flex-direction: column;
    }
    .row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
    }
    .total {
      border-top: 1px solid var(--line);
      margin-top: 8px;
      padding-top: 12px;
      font-size: 1.05rem;
    }
  `,
})
export class CheckoutPage {
  private store = inject(Store);
  private fb = inject(FormBuilder);

  items = this.store.selectSignal(cartFeature.selectItems);
  subtotal = this.store.selectSignal(cartFeature.selectSubtotal);
  submitting = this.store.selectSignal(checkoutFeature.selectSubmitting);
  error = this.store.selectSignal(checkoutFeature.selectError);
  fieldErrors = this.store.selectSignal(checkoutFeature.selectFieldErrors);
  site = this.store.selectSignal(siteFeature.selectSite);
  address = computed(() => {
    const a = this.site()?.address;
    return a ? `${a.line1}, ${a.city}, ${a.state} ${a.zip}` : '';
  });

  form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    phone: ['', [Validators.pattern(/^[0-9+()\-.\s]{7,30}$/)]],
    notes: ['', [Validators.maxLength(1000)]],
    website: [''],
  });

  showError(name: 'name' | 'email' | 'phone') {
    const c = this.form.controls[name];
    return (c.invalid && (c.touched || c.dirty)) || !!this.fieldErrors()[`customer.${name}`];
  }

  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.store.dispatch(
      CheckoutActions.submit({
        request: {
          customer: { name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim() },
          items: this.items().map((i) => ({ productId: i.productId, size: i.size, quantity: i.quantity })),
          notes: v.notes.trim(),
          website: v.website,
        },
      }),
    );
  }
}
