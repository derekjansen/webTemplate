import { Component, computed, effect, inject, OnDestroy } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Store } from '@ngrx/store';
import { Logo } from '../shared/logo';
import { AdminActions, adminFeature } from '../state/admin.state';
import { AuthActions, authFeature } from '../state/auth.state';

/** Shell for the staff dashboard: sidebar on desktop, top bar + tab bar on phones. */
@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Logo],
  template: `
    <div class="shell">
      <aside class="side">
        <a routerLink="/admin" class="brand"><app-logo [size]="34" /><span>Dashboard</span></a>
        <nav class="nav">
          <a routerLink="/admin" [routerLinkActiveOptions]="{ exact: true }" routerLinkActive="active">
            <span class="ico">▦</span>Overview
          </a>
          <a routerLink="/admin/orders" routerLinkActive="active">
            <span class="ico">✉</span>Orders
            @if (newCount() > 0) {
              <span class="count" [attr.aria-label]="newCount() + ' new orders'">{{ newCount() }}</span>
            }
          </a>
          <a routerLink="/admin/products" routerLinkActive="active"><span class="ico">❖</span>Products</a>
          <a routerLink="/admin/settings" routerLinkActive="active"><span class="ico">⚙</span>Shop settings</a>
          <a href="/" target="_blank" rel="noopener"><span class="ico">↗</span>View website</a>
        </nav>
        <div class="user">
          <div>
            <strong>{{ user()?.name }}</strong>
            <span class="role">{{ user()?.role === 'admin' ? 'Owner / admin' : 'Employee' }}</span>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" (click)="logout()">Log out</button>
        </div>
      </aside>

      <main class="content">
        @if (newCount() > 0) {
          <a routerLink="/admin/orders" [queryParams]="{ status: 'new' }" class="banner">
            🔔 You have {{ newCount() }} new {{ newCount() === 1 ? 'order' : 'orders' }} waiting
          </a>
        }
        <router-outlet />
      </main>
    </div>

    @if (notice(); as n) {
      <div class="toast" [class.error]="n.kind === 'error'" role="status">
        {{ n.text }}
        <button type="button" (click)="dismiss()" aria-label="Dismiss">×</button>
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      min-height: 100vh;
      background: #f3f1ec;
    }
    .shell {
      display: flex;
      flex-direction: column;
      min-height: 100vh;
    }
    .side {
      background: var(--blue-950);
      color: #d3deef;
      padding: 12px 16px;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px 16px;
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      color: #fff;
      text-decoration: none;
      font-family: var(--font-display);
      font-size: 1.1rem;
      margin-right: auto;
    }
    .nav {
      order: 3;
      width: 100%;
      display: flex;
      gap: 4px;
      overflow-x: auto;
    }
    .nav a {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      border-radius: var(--radius-sm);
      color: #d3deef;
      text-decoration: none;
      font-weight: 500;
      font-size: 0.93rem;
      white-space: nowrap;
      transition: background 0.2s;
    }
    .nav a:hover {
      background: rgb(255 255 255 / 7%);
    }
    .nav a.active {
      background: rgb(255 255 255 / 13%);
      color: #fff;
    }
    .ico {
      opacity: 0.7;
      width: 18px;
      text-align: center;
    }
    .count {
      margin-left: auto;
      min-width: 22px;
      height: 22px;
      padding: 0 6px;
      border-radius: 999px;
      background: var(--sun);
      color: var(--blue-950);
      font-size: 0.75rem;
      font-weight: 700;
      display: grid;
      place-items: center;
    }
    .user {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 0.85rem;
    }
    .user div {
      display: none;
    }
    .user .btn {
      color: #fff;
    }
    .user .btn:hover {
      background: rgb(255 255 255 / 10%);
    }
    .role {
      display: block;
      opacity: 0.7;
      font-size: 0.78rem;
    }
    .content {
      flex: 1;
      padding: 20px 16px 48px;
      max-width: 1180px;
      width: 100%;
    }
    @media (min-width: 960px) {
      .shell {
        flex-direction: row;
      }
      .side {
        width: 248px;
        height: 100vh;
        flex-direction: column;
        flex-wrap: nowrap;
        align-items: stretch;
        padding: 24px 16px;
      }
      .brand {
        margin: 0 0 24px 8px;
      }
      .nav {
        order: 0;
        flex-direction: column;
        flex: 1;
      }
      .user {
        flex-direction: column;
        align-items: stretch;
        padding: 16px 8px 0;
        border-top: 1px solid rgb(255 255 255 / 10%);
      }
      .user div {
        display: block;
      }
      .content {
        padding: 32px 40px 64px;
      }
    }
    .banner {
      display: block;
      margin-bottom: 20px;
      padding: 12px 16px;
      border-radius: var(--radius);
      background: var(--sun-100);
      color: #6f4a06;
      font-weight: 600;
      text-decoration: none;
      border: 1px solid #f3d9a8;
    }
    .toast {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 100;
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 12px 14px 12px 18px;
      border-radius: 999px;
      background: var(--blue-950);
      color: #fff;
      box-shadow: var(--shadow-lg);
      font-size: 0.92rem;
      animation: up 0.3s var(--ease);
      max-width: calc(100vw - 32px);
    }
    .toast.error {
      background: var(--red);
    }
    .toast button {
      border: 0;
      background: rgb(255 255 255 / 15%);
      color: #fff;
      width: 26px;
      height: 26px;
      border-radius: 50%;
      cursor: pointer;
    }
    @keyframes up {
      from {
        opacity: 0;
        transform: translate(-50%, 12px);
      }
    }
  `,
})
export class AdminLayout implements OnDestroy {
  private store = inject(Store);
  user = this.store.selectSignal(authFeature.selectUser);
  notice = this.store.selectSignal(adminFeature.selectNotice);
  private summary = this.store.selectSignal(adminFeature.selectSummary);
  newCount = computed(() => this.summary()?.byStatus.new ?? 0);
  private timer: ReturnType<typeof setInterval>;
  private noticeTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    // In-app alert: check for new orders now and every minute while the dashboard is open.
    this.store.dispatch(AdminActions.loadSummary());
    this.timer = setInterval(() => this.store.dispatch(AdminActions.loadSummary()), 60_000);

    // Auto-hide success messages after a few seconds.
    effect(() => {
      const n = this.notice();
      clearTimeout(this.noticeTimer);
      if (n?.kind === 'ok') this.noticeTimer = setTimeout(() => this.dismiss(), 3000);
    });
  }

  dismiss() {
    this.store.dispatch(AdminActions.dismissNotice());
  }

  logout() {
    this.store.dispatch(AuthActions.logout());
  }

  ngOnDestroy() {
    clearInterval(this.timer);
    clearTimeout(this.noticeTimer);
  }
}
