import { Component, computed, effect, inject, untracked } from '@angular/core';
import { type AbstractControl, FormBuilder, ReactiveFormsModule, type ValidationErrors, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import type { ShopSettings } from '../core/models';
import { AdminActions, adminFeature } from '../state/admin.state';
import { authFeature } from '../state/auth.state';

const LINK = /^https?:\/\/[^\s<>"']+$/i;

/** "1:30 PM" -> "13:30" (the value an <input type="time"> uses). */
function to24h(t: string | null): string {
  const m = t?.match(/^(\d{1,2}):(\d{2}) (AM|PM)$/);
  if (!m) return '';
  const h = (Number(m[1]) % 12) + (m[3] === 'PM' ? 12 : 0);
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}

/** "13:30" -> "1:30 PM" (how hours are stored and shown on the site). */
function to12h(t: string): string | null {
  const m = t.match(/^(\d{2}):(\d{2})/);
  if (!m) return null;
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}

/** An open day needs both times, and closing must be after opening. */
function dayValidator(group: AbstractControl): ValidationErrors | null {
  const { closed, open, close } = group.value as { closed: boolean; open: string; close: string };
  if (closed) return null;
  if (!open || !close) return { missing: true };
  return close <= open ? { order: true } : null;
}

@Component({
  selector: 'app-settings-page',
  imports: [ReactiveFormsModule],
  template: `
    <header class="head">
      <h1>Shop settings</h1>
      <p class="muted">Your shop's details on the website and in emails. Changes go live as soon as you save.</p>
    </header>

    @if (!isAdmin()) {
      <div class="alert" style="margin-bottom: 16px">Only the owner can change these settings.</div>
    }

    @if (!settings()) {
      <div class="skeleton" style="height: 320px"></div>
    } @else {
      <form [formGroup]="form" (ngSubmit)="save()" novalidate class="cols">
        <div class="col">
          <section class="card panel">
            <h3>About the shop</h3>
            <div class="field">
              <label for="name">Shop name</label>
              <input id="name" class="input" formControlName="name" [class.invalid]="bad('name')" />
              @if (bad('name')) {
                <span class="error">Shop name is required</span>
              }
            </div>
            <div class="field">
              <label for="tagline">Tagline</label>
              <input id="tagline" class="input" formControlName="tagline" />
              <span class="hint">The short line under the name on the home page.</span>
            </div>
            <div class="field">
              <label for="about">About</label>
              <textarea id="about" class="textarea" formControlName="about" rows="5"></textarea>
            </div>
          </section>

          <section class="card panel" formGroupName="address">
            <h3>Address &amp; contact</h3>
            <div class="field">
              <label for="line1">Street address</label>
              <input id="line1" class="input" formControlName="line1" autocomplete="address-line1" />
            </div>
            <div class="field">
              <label for="line2">Address line 2 <span class="muted">(optional)</span></label>
              <input id="line2" class="input" formControlName="line2" autocomplete="address-line2" />
            </div>
            <div class="three">
              <div class="field">
                <label for="city">City</label>
                <input id="city" class="input" formControlName="city" />
              </div>
              <div class="field">
                <label for="state">State</label>
                <input id="state" class="input" formControlName="state" />
              </div>
              <div class="field">
                <label for="zip">ZIP</label>
                <input id="zip" class="input" formControlName="zip" inputmode="numeric" />
              </div>
            </div>
          </section>

          <section class="card panel">
            <div class="two">
              <div class="field">
                <label for="phone">Phone</label>
                <input id="phone" class="input" formControlName="phone" type="tel" />
              </div>
              <div class="field">
                <label for="email">Public email</label>
                <input id="email" class="input" formControlName="email" type="email" [class.invalid]="bad('email')" />
                @if (bad('email')) {
                  <span class="error">Enter a valid email</span>
                }
              </div>
            </div>
            <div formGroupName="social" class="two">
              <div class="field">
                <label for="instagram">Instagram link</label>
                <input id="instagram" class="input" formControlName="instagram" placeholder="https://instagram.com/yourshop" [class.invalid]="bad('social.instagram')" />
              </div>
              <div class="field">
                <label for="facebook">Facebook link</label>
                <input id="facebook" class="input" formControlName="facebook" placeholder="https://facebook.com/yourshop" [class.invalid]="bad('social.facebook')" />
              </div>
            </div>
            @if (bad('social.instagram') || bad('social.facebook')) {
              <span class="error">Links must start with https://</span>
            }
            <span class="hint">Leave a link empty to hide that icon.</span>
          </section>

          <section class="card panel">
            <h3>Notes for customers</h3>
            <div class="field">
              <label for="pickupNote">Pick-up note</label>
              <textarea id="pickupNote" class="textarea" formControlName="pickupNote" rows="3"></textarea>
              <span class="hint">Shown at checkout and in the order confirmation email.</span>
            </div>
            <div class="field">
              <label for="paymentNote">Payment note</label>
              <textarea id="paymentNote" class="textarea" formControlName="paymentNote" rows="3"></textarea>
            </div>
          </section>
        </div>

        <div class="col">
          <section class="card panel">
            <h3>Opening hours</h3>
            <div formArrayName="hours" class="hours">
              @for (day of form.controls.hours.controls; track $index; let i = $index) {
                <div class="day" [formGroupName]="i" [class.invalid-row]="day.invalid && day.touched">
                  <span class="day-name">{{ day.controls.day.value }}</span>
                  <label class="check small">
                    <input type="checkbox" formControlName="closed" /> Closed
                  </label>
                  @if (!day.controls.closed.value) {
                    <div class="times">
                      <input class="input" type="time" formControlName="open" [attr.aria-label]="day.controls.day.value + ' opening time'" />
                      <span>–</span>
                      <input class="input" type="time" formControlName="close" [attr.aria-label]="day.controls.day.value + ' closing time'" />
                    </div>
                  }
                  @if (day.touched && day.errors?.['missing']) {
                    <span class="error">Set both times or tick Closed</span>
                  } @else if (day.touched && day.errors?.['order']) {
                    <span class="error">Closing time must be after opening</span>
                  }
                </div>
              }
            </div>
          </section>

          <section class="card panel" formGroupName="notifications">
            <h3>Customer emails</h3>
            <p class="hint">Customers always get an email when they place an order. These are extra, and you can switch them off.</p>
            <label class="check">
              <input type="checkbox" formControlName="orderReady" />
              <span><strong>Ready for pick-up</strong><br /><span class="hint">Email the customer when you mark their order ready, with your address and hours.</span></span>
            </label>
            <label class="check">
              <input type="checkbox" formControlName="orderCancelled" />
              <span><strong>Order cancelled</strong><br /><span class="hint">Let the customer know when you cancel their order. Your staff notes are never included.</span></span>
            </label>
          </section>

          @if (isAdmin()) {
            <button type="submit" class="btn btn-primary btn-block" [disabled]="saving() || form.pristine">
              {{ saving() ? 'Saving…' : form.pristine ? 'No changes' : 'Save settings' }}
            </button>
          }
        </div>
      </form>
    }
  `,
  styles: `
    .head {
      margin-bottom: 16px;
    }
    .head h1 {
      margin: 0 0 4px;
      font-size: 1.8rem;
    }
    .cols,
    .col {
      display: grid;
      gap: 20px;
      align-items: start;
    }
    @media (min-width: 1000px) {
      .cols {
        grid-template-columns: 1.4fr 1fr;
      }
    }
    .panel {
      padding: 20px;
    }
    .panel h3 {
      font-size: 1.05rem;
      margin-bottom: 8px;
    }
    .hint {
      font-size: 0.8rem;
      color: var(--muted);
    }
    .two,
    .three {
      display: grid;
      gap: 0 12px;
    }
    @media (min-width: 600px) {
      .two {
        grid-template-columns: 1fr 1fr;
      }
      .three {
        grid-template-columns: 2fr 1fr 1fr;
      }
    }
    .check {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 8px 0;
      cursor: pointer;
    }
    .check input {
      width: 18px;
      height: 18px;
      margin-top: 2px;
      flex: none;
      accent-color: var(--blue-900);
    }
    .check.small {
      padding: 0;
      font-size: 0.85rem;
      align-items: center;
    }
    .hours {
      display: grid;
    }
    .day {
      display: grid;
      grid-template-columns: 96px auto;
      align-items: center;
      gap: 8px 12px;
      padding: 10px 0;
      border-bottom: 1px solid var(--line);
    }
    .day:last-child {
      border-bottom: 0;
    }
    .day-name {
      font-weight: 600;
    }
    .times {
      grid-column: 1 / -1;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .times .input {
      padding: 8px 10px;
    }
    .day .error {
      grid-column: 1 / -1;
    }
  `,
})
export class SettingsPage {
  private store = inject(Store);
  private fb = inject(FormBuilder).nonNullable;
  settings = this.store.selectSignal(adminFeature.selectSettings);
  saving = this.store.selectSignal(adminFeature.selectSaving);
  private user = this.store.selectSignal(authFeature.selectUser);
  isAdmin = computed(() => this.user()?.role === 'admin');

  private link = Validators.pattern(LINK);

  form = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
    tagline: ['', Validators.maxLength(160)],
    about: ['', Validators.maxLength(2000)],
    address: this.fb.group({ line1: [''], line2: [''], city: [''], state: [''], zip: [''] }),
    phone: [''],
    email: ['', Validators.email],
    social: this.fb.group({ instagram: ['', this.link], facebook: ['', this.link] }),
    hours: this.fb.array<ReturnType<SettingsPage['dayGroup']>>([]),
    pickupNote: ['', Validators.maxLength(500)],
    paymentNote: ['', Validators.maxLength(500)],
    notifications: this.fb.group({ orderReady: [true], orderCancelled: [true] }),
  });

  constructor() {
    this.store.dispatch(AdminActions.loadSettings());

    // Fill the form when settings load, and again with what the server saved.
    effect(() => {
      const s = this.settings();
      const admin = this.isAdmin();
      if (!s) return;
      untracked(() => {
        const { hours, ...rest } = s;
        this.form.controls.hours.clear();
        for (const h of hours) this.form.controls.hours.push(this.dayGroup(h.day, h.open, h.close));
        this.form.reset({ ...rest, hours: this.form.controls.hours.getRawValue() });
        if (admin) this.form.enable();
        else this.form.disable();
      });
    });
  }

  private dayGroup(day: string, open: string | null, close: string | null) {
    return this.fb.group(
      { day: [day], closed: [!open || !close], open: [to24h(open)], close: [to24h(close)] },
      { validators: dayValidator },
    );
  }

  bad(path: string) {
    const c = this.form.get(path);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const settings: ShopSettings = {
      ...v,
      hours: v.hours.map((h) => ({
        day: h.day,
        open: h.closed ? null : to12h(h.open),
        close: h.closed ? null : to12h(h.close),
      })),
    };
    this.store.dispatch(AdminActions.saveSettings({ settings }));
  }
}
