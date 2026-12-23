import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { Store } from '@ngrx/store';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Logo } from '../shared/logo';
import { cartFeature } from '../state/cart.state';
import { siteFeature } from '../state/site.state';

@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive, Logo],
  template: `
    <header class="header" [class.open]="menuOpen()">
      <div class="container bar">
        <a routerLink="/" class="brand" (click)="menuOpen.set(false)">
          <app-logo [size]="38" />
          <span class="brand-name">{{ name() }}</span>
        </a>

        <nav class="nav" aria-label="Main">
          <a routerLink="/shop" routerLinkActive="active" (click)="menuOpen.set(false)">Shop</a>
          @for (c of categories(); track c.slug) {
            <a routerLink="/shop" [queryParams]="{ category: c.slug }" class="cat-link" (click)="menuOpen.set(false)">{{ c.name }}</a>
          }
          <a routerLink="/" fragment="visit" (click)="menuOpen.set(false)">Visit</a>
        </nav>

        <div class="actions">
          <a routerLink="/cart" class="cart" [attr.aria-label]="'Cart, ' + count() + ' items'" (click)="menuOpen.set(false)">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M6 7h12l-1 13H7L6 7Z" /><path d="M9 7a3 3 0 0 1 6 0" />
            </svg>
            @if (count() > 0) {
              <span class="badge">{{ count() }}</span>
            }
          </a>
          <button class="menu-btn" type="button" (click)="menuOpen.set(!menuOpen())" [attr.aria-expanded]="menuOpen()" aria-label="Menu">
            <span></span><span></span>
          </button>
        </div>
      </div>
    </header>
  `,
  styles: `
    .header {
      position: sticky;
      top: 0;
      z-index: 50;
      background: rgb(247 243 234 / 82%);
      backdrop-filter: saturate(160%) blur(14px);
      -webkit-backdrop-filter: saturate(160%) blur(14px);
      border-bottom: 1px solid rgb(0 0 0 / 6%);
    }
    .bar {
      height: var(--header-h);
      display: flex;
      align-items: center;
      gap: 16px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: var(--blue-950);
      margin-right: auto;
    }
    .brand-name {
      font-family: var(--font-display);
      font-weight: 600;
      font-size: 1.15rem;
      letter-spacing: -0.01em;
    }
    .nav {
      display: none;
    }
    .nav a {
      color: var(--ink);
      text-decoration: none;
      font-weight: 500;
      font-size: 0.95rem;
      padding: 8px 12px;
      border-radius: 999px;
      transition: background 0.2s;
    }
    .nav a:hover,
    .nav a.active {
      background: rgb(31 79 143 / 8%);
    }
    .actions {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .cart {
      position: relative;
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      color: var(--blue-950);
      transition: background 0.2s;
    }
    .cart:hover {
      background: rgb(31 79 143 / 8%);
    }
    .badge {
      position: absolute;
      top: 3px;
      right: 1px;
      min-width: 19px;
      height: 19px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--sun);
      color: var(--blue-950);
      font-size: 0.7rem;
      font-weight: 700;
      display: grid;
      place-items: center;
      animation: pop 0.3s var(--ease);
    }
    @keyframes pop {
      from {
        transform: scale(0.4);
      }
    }
    .menu-btn {
      width: 44px;
      height: 44px;
      border: 0;
      background: transparent;
      border-radius: 50%;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      gap: 6px;
      cursor: pointer;
    }
    .menu-btn span {
      width: 20px;
      height: 2px;
      background: var(--blue-950);
      border-radius: 2px;
      transition: transform 0.25s var(--ease);
    }
    .open .menu-btn span:first-child {
      transform: translateY(4px) rotate(45deg);
    }
    .open .menu-btn span:last-child {
      transform: translateY(-4px) rotate(-45deg);
    }

    /* Mobile menu panel */
    .open .nav {
      display: flex;
      flex-direction: column;
      position: absolute;
      top: var(--header-h);
      left: 0;
      right: 0;
      padding: 12px 20px 24px;
      background: var(--paper);
      border-bottom: 1px solid var(--line);
      box-shadow: var(--shadow);
      animation: drop 0.25s var(--ease);
    }
    .open .nav a {
      padding: 14px 12px;
      font-size: 1.05rem;
    }
    @keyframes drop {
      from {
        opacity: 0;
        transform: translateY(-8px);
      }
    }

    @media (min-width: 900px) {
      .nav,
      .open .nav {
        display: flex;
        flex-direction: row;
        position: static;
        padding: 0;
        background: none;
        border: 0;
        box-shadow: none;
        animation: none;
        gap: 2px;
      }
      .open .nav a {
        padding: 8px 12px;
        font-size: 0.95rem;
      }
      .menu-btn {
        display: none;
      }
    }
    @media (min-width: 900px) and (max-width: 1080px) {
      .cat-link {
        display: none;
      }
    }
  `,
})
export class SiteHeader {
  private store = inject(Store);
  private site = this.store.selectSignal(siteFeature.selectSite);
  name = computed(() => this.site()?.name ?? 'Sun & Fern Print Co.');
  categories = computed(() => this.site()?.categories ?? []);
  count = this.store.selectSignal(cartFeature.selectCount);
  menuOpen = signal(false);

  constructor() {
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.menuOpen.set(false));
  }
}
