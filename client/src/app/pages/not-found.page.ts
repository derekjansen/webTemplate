import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <section class="section">
      <div class="container" style="text-align: center; max-width: 560px">
        <span class="eyebrow">404</span>
        <h1>This page wandered off</h1>
        <p class="muted">The page you're looking for doesn't exist or has moved.</p>
        <a routerLink="/" class="btn btn-primary">Go home</a>
      </div>
    </section>
  `,
})
export class NotFoundPage {}
