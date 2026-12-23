import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { STATUS_ACTIONS, STATUS_LABELS, type OrderStatus } from '../core/models';
import { MoneyPipe } from '../shared/money.pipe';
import { AdminActions, adminFeature } from '../state/admin.state';

@Component({
  selector: 'app-order-detail-page',
  imports: [RouterLink, MoneyPipe, DatePipe],
  template: `
    <a routerLink="/admin/orders" class="back">← All orders</a>

    @if (order(); as o) {
      <header class="head">
        <div>
          <h1>{{ o.orderNumber }}</h1>
          <p class="muted">Placed {{ o.createdAt | date: 'EEEE, MMM d, y · h:mm a' }}</p>
        </div>
        <span class="pill big status-{{ o.status }}">{{ labels[o.status] }}</span>
      </header>

      <!-- Next steps -->
      @if (actions().length) {
        <section class="card steps">
          <div class="steps-row">
            @for (a of actions(); track a.to) {
              <button type="button" class="btn" [class.btn-primary]="!a.danger && $first" [class.btn-outline]="!a.danger && !$first" [class.btn-danger]="a.danger" [disabled]="saving()" (click)="change(a.to, a.danger)">
                {{ a.label }}
              </button>
            }
          </div>
          <input class="input note" placeholder="Optional note for the history (e.g. 'called, picking up Friday')" [value]="note()" (input)="note.set($any($event.target).value)" maxlength="500" />
        </section>
      }

      <div class="cols">
        <div class="main">
          <section class="card panel">
            <h3>Items</h3>
            <ul class="items">
              @for (i of o.items; track $index) {
                <li>
                  <img [src]="i.image" alt="" />
                  <span>
                    <a [routerLink]="['/shop', i.slug]" target="_blank">{{ i.name }}</a>
                    @if (i.size) {
                      <small class="muted">Size {{ i.size }}</small>
                    }
                  </span>
                  <span class="muted">{{ i.quantity }} × {{ i.price | money }}</span>
                  <strong>{{ i.price * i.quantity | money }}</strong>
                </li>
              }
            </ul>
            <div class="total"><span>Total (due at pick-up)</span><strong>{{ o.total | money }}</strong></div>
            <p class="muted small">Payment: {{ o.paymentStatus === 'paid' ? 'Paid' : 'Not paid yet (collect at pick-up)' }} · Pick-up order</p>
          </section>

          @if (o.customerNotes) {
            <section class="card panel note-card">
              <h3>Customer note</h3>
              <p>{{ o.customerNotes }}</p>
            </section>
          }

          <section class="card panel">
            <h3>Staff notes</h3>
            <p class="muted small">Only visible to staff.</p>
            <textarea class="textarea" [value]="staffNotes()" (input)="staffNotes.set($any($event.target).value)" maxlength="2000"></textarea>
            <button type="button" class="btn btn-outline btn-sm save" (click)="saveNotes()" [disabled]="saving() || staffNotes() === o.staffNotes">Save notes</button>
          </section>
        </div>

        <aside class="side">
          <section class="card panel">
            <h3>Customer</h3>
            <p class="cust">
              <strong>{{ o.customer.name }}</strong><br />
              <a [href]="'mailto:' + o.customer.email + '?subject=Your order ' + o.orderNumber">{{ o.customer.email }}</a><br />
              @if (o.customer.phone) {
                <a [href]="'tel:' + o.customer.phone">{{ o.customer.phone }}</a>
              } @else {
                <span class="muted">No phone given</span>
              }
            </p>
          </section>

          <section class="card panel">
            <h3>History</h3>
            <ol class="timeline">
              @for (h of history(); track $index) {
                <li>
                  <span class="pill status-{{ h.status }}">{{ labels[h.status] }}</span>
                  <small class="muted">{{ h.at | date: 'MMM d, h:mm a' }} · {{ h.by }}@if (h.customerEmailed) { · ✉ customer emailed }</small>
                  @if (h.note) {
                    <p>{{ h.note }}</p>
                  }
                </li>
              }
            </ol>
          </section>
        </aside>
      </div>
    } @else {
      <div class="skeleton" style="height: 300px; margin-top: 16px"></div>
    }
  `,
  styles: `
    .back {
      display: inline-block;
      margin-bottom: 12px;
      text-decoration: none;
      font-size: 0.9rem;
    }
    .head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      margin-bottom: 16px;
    }
    .head h1 {
      margin: 0;
      font-size: 1.9rem;
    }
    .head p {
      margin: 0;
    }
    .pill.big {
      font-size: 0.9rem;
      padding: 6px 14px;
    }
    .steps {
      padding: 16px;
      margin-bottom: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .steps-row {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .cols {
      display: grid;
      gap: 20px;
    }
    @media (min-width: 1000px) {
      .cols {
        grid-template-columns: 1.6fr 1fr;
        align-items: start;
      }
    }
    .main,
    .side {
      display: grid;
      gap: 20px;
    }
    .panel {
      padding: 20px;
    }
    .panel h3 {
      font-size: 1.05rem;
      margin-bottom: 12px;
    }
    .items {
      list-style: none;
      padding: 0;
      margin: 0;
    }
    .items li {
      display: grid;
      grid-template-columns: 52px 1fr auto;
      gap: 12px;
      align-items: center;
      padding: 10px 0;
      border-bottom: 1px solid #f0ece4;
    }
    .items li > strong {
      grid-column: 3;
    }
    .items li > .muted {
      grid-column: 2;
      grid-row: 2;
      font-size: 0.85rem;
    }
    @media (min-width: 600px) {
      .items li {
        grid-template-columns: 52px 1fr auto auto;
      }
      .items li > .muted {
        grid-column: auto;
        grid-row: auto;
      }
      .items li > strong {
        grid-column: auto;
      }
    }
    .items img {
      width: 52px;
      height: 52px;
      border-radius: 8px;
      object-fit: cover;
      grid-row: span 2;
    }
    @media (min-width: 600px) {
      .items img {
        grid-row: auto;
      }
    }
    .items small {
      display: block;
    }
    .total {
      display: flex;
      justify-content: space-between;
      padding: 14px 0 6px;
      font-size: 1.1rem;
    }
    .small {
      font-size: 0.85rem;
    }
    .note-card {
      background: var(--sun-100);
    }
    .note-card p {
      margin: 0;
      white-space: pre-wrap;
    }
    .save {
      margin-top: 10px;
    }
    .cust {
      line-height: 1.8;
      margin: 0;
    }
    .timeline {
      list-style: none;
      padding: 0 0 0 16px;
      margin: 0;
      border-left: 2px solid var(--line);
    }
    .timeline li {
      position: relative;
      padding: 0 0 16px 12px;
    }
    .timeline li::before {
      content: '';
      position: absolute;
      left: -23px;
      top: 6px;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: var(--surface);
      border: 2px solid var(--blue-500);
    }
    .timeline small {
      display: block;
      margin-top: 4px;
    }
    .timeline p {
      margin: 4px 0 0;
      font-size: 0.88rem;
    }
  `,
})
export class OrderDetailPage {
  id = input.required<string>();
  private store = inject(Store);
  labels = STATUS_LABELS;
  private current = this.store.selectSignal(adminFeature.selectOrder);
  saving = this.store.selectSignal(adminFeature.selectSaving);
  order = computed(() => (this.current()?._id === this.id() ? this.current() : null));
  actions = computed(() => (this.order() ? STATUS_ACTIONS[this.order()!.status] : []));
  history = computed(() => [...(this.order()?.statusHistory ?? [])].reverse());
  note = signal('');
  staffNotes = signal('');

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.store.dispatch(AdminActions.loadOrder({ id })));
    });
    // When the order (re)loads, reset the inputs.
    effect(() => {
      const o = this.order();
      untracked(() => {
        this.staffNotes.set(o?.staffNotes ?? '');
        this.note.set('');
      });
    });
  }

  change(status: OrderStatus, danger?: boolean) {
    if (danger && !confirm('Cancel this order? Items will be put back in stock. This cannot be undone.')) return;
    this.store.dispatch(AdminActions.changeStatus({ id: this.id(), status, note: this.note().trim() }));
  }

  saveNotes() {
    this.store.dispatch(AdminActions.saveStaffNotes({ id: this.id(), staffNotes: this.staffNotes() }));
  }
}
