import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { STATUS_LABELS } from '../core/models';
import { MoneyPipe } from '../shared/money.pipe';
import { AdminActions, adminFeature } from '../state/admin.state';

@Component({
  selector: 'app-orders-page',
  imports: [RouterLink, MoneyPipe, DatePipe],
  template: `
    <header class="head">
      <h1>Orders</h1>
      <input class="input search" type="search" placeholder="Search name, email or order #" [value]="query()" (input)="query.set($any($event.target).value)" />
    </header>

    <nav class="tabs" aria-label="Filter by status">
      @for (t of tabs; track t.value) {
        <a routerLink="/admin/orders" [queryParams]="{ status: t.value || null }" class="tab" [class.active]="current() === t.value">
          {{ t.label }}
          @if (t.value === 'new' && newCount() > 0) {
            <span class="dot">{{ newCount() }}</span>
          }
        </a>
      }
    </nav>

    <div class="card list-card">
      @if (loading() && orders().length === 0) {
        <div class="skeleton" style="height: 200px; margin: 16px"></div>
      } @else {
        <table class="table">
          <thead>
            <tr><th>Order</th><th>Customer</th><th class="hide-sm">Date</th><th class="hide-sm">Items</th><th>Total</th><th>Status</th></tr>
          </thead>
          <tbody>
            @for (o of filtered(); track o._id) {
              <tr [routerLink]="['/admin/orders', o._id]" tabindex="0" (keydown.enter)="open(o._id)">
                <td><strong>{{ o.orderNumber }}</strong></td>
                <td>
                  {{ o.customer.name }}
                  <small class="muted block">{{ o.customer.email }}</small>
                </td>
                <td class="hide-sm">{{ o.createdAt | date: 'MMM d, h:mm a' }}</td>
                <td class="hide-sm">{{ itemCount(o.items) }}</td>
                <td>{{ o.total | money }}</td>
                <td><span class="pill status-{{ o.status }}">{{ labels[o.status] }}</span></td>
              </tr>
            } @empty {
              <tr><td colspan="6" class="empty muted">No orders here.</td></tr>
            }
          </tbody>
        </table>
      }
    </div>
  `,
  styles: `
    .head {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
    }
    .head h1 {
      margin: 0;
      font-size: 1.9rem;
    }
    .search {
      max-width: 320px;
    }
    .tabs {
      display: flex;
      gap: 6px;
      overflow-x: auto;
      margin-bottom: 16px;
      padding-bottom: 4px;
    }
    .tab {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: none;
      padding: 8px 14px;
      border-radius: 999px;
      color: var(--ink);
      text-decoration: none;
      font-size: 0.9rem;
      font-weight: 500;
      background: var(--surface);
      border: 1px solid var(--line);
    }
    .tab.active {
      background: var(--blue-900);
      color: #fff;
      border-color: var(--blue-900);
    }
    .dot {
      background: var(--sun);
      color: var(--blue-950);
      border-radius: 999px;
      padding: 0 7px;
      font-size: 0.75rem;
      font-weight: 700;
    }
    .list-card {
      overflow-x: auto;
    }
    .table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.92rem;
    }
    th {
      text-align: left;
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--muted);
      font-weight: 600;
      padding: 14px 16px;
      border-bottom: 1px solid var(--line);
    }
    td {
      padding: 14px 16px;
      border-bottom: 1px solid #f0ece4;
      vertical-align: middle;
    }
    tbody tr {
      cursor: pointer;
      transition: background 0.15s;
    }
    tbody tr:hover {
      background: #faf8f4;
    }
    .block {
      display: block;
      font-size: 0.8rem;
    }
    .empty {
      text-align: center;
      padding: 40px;
      cursor: default;
    }
    @media (max-width: 700px) {
      .hide-sm {
        display: none;
      }
      td,
      th {
        padding: 12px 10px;
      }
    }
  `,
})
export class OrdersPage {
  /** From ?status= in the URL. Default: open orders. */
  status = input<string>();
  private store = inject(Store);
  labels = STATUS_LABELS;
  orders = this.store.selectSignal(adminFeature.selectOrders);
  loading = this.store.selectSignal(adminFeature.selectOrdersLoading);
  private summary = this.store.selectSignal(adminFeature.selectSummary);
  newCount = computed(() => this.summary()?.byStatus.new ?? 0);
  current = computed(() => this.status() ?? 'open');
  query = signal('');

  tabs = [
    { value: 'open', label: 'Open' },
    { value: 'new', label: 'New' },
    { value: 'in_progress', label: 'In progress' },
    { value: 'ready', label: 'Ready' },
    { value: 'completed', label: 'Picked up' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'all', label: 'All' },
  ];

  filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return this.orders();
    return this.orders().filter((o) =>
      [o.orderNumber, o.customer.name, o.customer.email].some((v) => v.toLowerCase().includes(q)),
    );
  });

  constructor() {
    effect(() => {
      const s = this.current();
      this.store.dispatch(AdminActions.loadOrders({ status: s === 'all' ? '' : s }));
    });
  }

  itemCount(items: { quantity: number }[]) {
    return items.reduce((n, i) => n + i.quantity, 0);
  }

  private router = inject(Router);

  /** Keyboard access for table rows. */
  open(id: string) {
    void this.router.navigate(['/admin/orders', id]);
  }
}
