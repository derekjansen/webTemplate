import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { Logo } from '../shared/logo';
import { siteFeature } from '../state/site.state';

@Component({
  selector: 'app-site-footer',
  imports: [RouterLink, Logo],
  template: `
    @if (site(); as s) {
      <footer class="footer">
        <div class="container grid">
          <div class="brand">
            <div class="row"><app-logo [size]="40" /><strong>{{ s.name }}</strong></div>
            <p>{{ s.tagline }}</p>
            <div class="social">
              @if (s.social.instagram) {
                <a [href]="s.social.instagram" target="_blank" rel="noopener noreferrer">Instagram</a>
              }
              @if (s.social.facebook) {
                <a [href]="s.social.facebook" target="_blank" rel="noopener noreferrer">Facebook</a>
              }
            </div>
          </div>
          <div>
            <h4>Visit</h4>
            <p>
              {{ s.address.line1 }}<br />
              @if (s.address.line2) {
                {{ s.address.line2 }}<br />
              }
              {{ s.address.city }}{{ s.address.city && (s.address.state || s.address.zip) ? ',' : '' }} {{ s.address.state }} {{ s.address.zip }}
            </p>
            <p>
              @if (s.phone) {
                <a [href]="'tel:' + s.phone">{{ s.phone }}</a><br />
              }
              @if (s.email) {
                <a [href]="'mailto:' + s.email">{{ s.email }}</a>
              }
            </p>
          </div>
          <div>
            <h4>Hours</h4>
            <ul class="hours">
              @for (h of s.hours; track h.day) {
                <li>
                  <span>{{ h.day.slice(0, 3) }}</span>
                  <span>{{ h.open ? h.open + ' – ' + h.close : 'Closed' }}</span>
                </li>
              }
            </ul>
          </div>
          <div>
            <h4>Shop</h4>
            <ul class="links">
              <li><a routerLink="/shop">All products</a></li>
              @for (c of s.categories; track c.slug) {
                <li><a routerLink="/shop" [queryParams]="{ category: c.slug }">{{ c.name }}</a></li>
              }
            </ul>
          </div>
        </div>
        <div class="container bottom">
          <span>© {{ year }} {{ s.name }}</span>
          <a routerLink="/admin">Staff login</a>
        </div>
      </footer>
    }
  `,
  styles: `
    .footer {
      background: var(--blue-950);
      color: #c9d6ea;
      padding: 56px 0 24px;
      margin-top: 40px;
      font-size: 0.92rem;
    }
    .grid {
      display: grid;
      gap: 32px;
      grid-template-columns: 1fr;
    }
    @media (min-width: 640px) {
      .grid {
        grid-template-columns: 1fr 1fr;
      }
    }
    @media (min-width: 1000px) {
      .grid {
        grid-template-columns: 1.4fr 1fr 1fr 1fr;
      }
    }
    .row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 12px;
      color: #fff;
      font-family: var(--font-display);
      font-size: 1.15rem;
    }
    h4 {
      color: #fff;
      font-family: var(--font-body);
      font-size: 0.8rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      margin-bottom: 14px;
    }
    a {
      color: #e9eef7;
      text-decoration: none;
    }
    a:hover {
      text-decoration: underline;
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .hours li {
      display: flex;
      justify-content: space-between;
      max-width: 220px;
      padding: 2px 0;
    }
    .links li {
      padding: 3px 0;
    }
    .social {
      display: flex;
      gap: 16px;
    }
    .bottom {
      display: flex;
      justify-content: space-between;
      border-top: 1px solid rgb(255 255 255 / 10%);
      margin-top: 40px;
      padding-top: 20px;
      font-size: 0.82rem;
      color: #8fa3c2;
    }
    .bottom a {
      color: #8fa3c2;
    }
  `,
})
export class SiteFooter {
  site = inject(Store).selectSignal(siteFeature.selectSite);
  year = new Date().getFullYear();
}
