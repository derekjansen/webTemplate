import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { STATUS_LABELS, type OrderStatus } from '../core/models';
import { MoneyPipe } from '../shared/money.pipe';
import { AdminActions, adminFeature } from '../state/admin.state';
import { authFeature } from '../state/auth.state';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, MoneyPipe, DatePipe],
  template: `
    <header class="page-head">
      <div>
        <h1>Hi, {{ firstName() }} 👋</h1>
        <p class="muted">Here's what's happening at the shop.</p>
      </div>
    </header>

    <div class="stats">
      @for (s of statCards; track s.status) {
        <a class="stat card" [routerLink]="['/admin/orders']" [queryParams]="{ status: s.status }">
          <span class="pill status-{{ s.status }}">{{ labels[s.status] }}</span>
          <strong>{{ summary()?.byStatus?.[s.status] ?? '–' }}</strong>
          <small class="muted">{{ s.hint }}</small>
        </a>
      }
    </div>

    <div class="cols">
      <section class="card panel">
        <div class="panel-head">
          <h3>Open orders</h3>
          <a routerLink="/admin/orders" class="btn btn-ghost btn-sm">See all</a>
        </div>
        @if (loading() && orders().length === 0) {
          <div class="skeleton" style="height: 120px"></div>
        } @else {
          <ul class="list">
            @for (o of orders().slice(0, 8); track o._id) {
              <li>
                <a [routerLink]="['/admin/orders', o._id]">
                  <span>
                    <strong>{{ o.orderNumber }}</strong> · {{ o.customer.name }}
                    <small class="muted">{{ o.createdAt | date: 'MMM d, h:mm a' }}</small>
                  </span>
                  <span class="right">
                    <span class="pill status-{{ o.status }}">{{ labels[o.status] }}</span>
                    <strong>{{ o.total | money }}</strong>
                  </span>
                </a>
              </li>
            } @empty {
              <li class="empty muted">No open orders right now. 🎉</li>
            }
          </ul>
        }
      </section>

      <section class="card panel">
        <div class="panel-head">
          <h3>Low stock</h3>
          <a routerLink="/admin/products" class="btn btn-ghost btn-sm">Products</a>
        </div>
        <ul class="list">
          @for (p of summary()?.lowStock ?? []; track p._id) {
            <li>
              <a [routerLink]="['/admin/products', p._id]">
                <span>{{ p.name }}</span>
                <span class="pill" [class.danger]="p.stock === 0" [class.warn]="p.stock > 0">
                  {{ p.stock === 0 ? 'Sold out' : p.stock + ' left' }}
                </span>
              </a>
            </li>
          } @empty {
            <li class="empty muted">Everything is well stocked.</li>
          }
        </ul>
      </section>
    </div>
  `,
  styles: `
    .page-head {
      margin-bottom: 24px;
    }
    .page-head h1 {
      font-size: 1.9rem;
      margin-bottom: 4px;
    }
    .stats {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
      margin-bottom: 24px;
    }
    @media (min-width: 900px) {
      .stats {
        grid-template-columns: repeat(4, 1fr);
        gap: 16px;
      }
    }
    .stat {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 6px;
      padding: 18px;
      text-decoration: none;
      color: inherit;
      transition:
        transform 0.2s var(--ease),
        box-shadow 0.2s;
    }
    .stat:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow);
    }
    .stat strong {
      font-size: 2rem;
      font-family: var(--font-display);
      color: var(--blue-950);
      line-height: 1.1;
    }
    .stat small {
      font-size: 0.8rem;
    }
    .cols {
      display: grid;
      gap: 20px;
    }
    @media (min-width: 1000px) {
      .cols {
        grid-template-columns: 1.6fr 1fr;
      }
    }
    .panel {
      padding: 20px;
    }
    .panel-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
    }
    .panel-head h3 {
      margin: 0;
    }
    .list {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .list li + li {
      border-top: 1px solid #f0ece4;
    }
    .list a {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 12px 8px;
      color: inherit;
      text-decoration: none;
      border-radius: var(--radius-sm);
    }
    .list a:hover {
      background: #faf8f4;
    }
    .list small {
      display: block;
      font-size: 0.8rem;
    }
    .right {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .empty {
      padding: 20px 8px;
    }
  `,
})
export class DashboardPage {
  private store = inject(Store);
  labels = STATUS_LABELS;
  summary = this.store.selectSignal(adminFeature.selectSummary);
  orders = this.store.selectSignal(adminFeature.selectOrders);
  loading = this.store.selectSignal(adminFeature.selectOrdersLoading);
  private user = this.store.selectSignal(authFeature.selectUser);
  firstName = () => this.user()?.name.split(' ')[0] ?? 'there';

  statCards: { status: OrderStatus; hint: string }[] = [
    { status: 'new', hint: 'Need a look' },
    { status: 'in_progress', hint: 'Being made / packed' },
    { status: 'ready', hint: 'Waiting for pick-up' },
    { status: 'completed', hint: 'All time' },
  ];

  constructor() {
    this.store.dispatch(AdminActions.loadOrders({ status: 'open' }));
  }
}
