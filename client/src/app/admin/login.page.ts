import { Component, inject, input } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { Logo } from '../shared/logo';
import { AuthActions, authFeature } from '../state/auth.state';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink, Logo],
  template: `
    <div class="wrap">
      <form class="card box" [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <a routerLink="/" class="brand"><app-logo [size]="44" /></a>
        <h1>Staff login</h1>
        <p class="muted">Sign in to manage orders and products.</p>

        <div class="field">
          <label for="email">Email</label>
          <input id="email" type="email" class="input" formControlName="email" autocomplete="username" />
        </div>
        <div class="field">
          <label for="password">Password</label>
          <input id="password" type="password" class="input" formControlName="password" autocomplete="current-password" />
        </div>

        @if (error()) {
          <div class="alert error" role="alert">{{ error() }}</div>
        }

        <button class="btn btn-primary btn-block" type="submit" [disabled]="loading() || form.invalid">
          {{ loading() ? 'Signing in…' : 'Sign in' }}
        </button>
        <a routerLink="/" class="back">← Back to the website</a>
      </form>
    </div>
  `,
  styles: `
    .wrap {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 20px;
      background:
        radial-gradient(circle at 20% 10%, rgb(58 120 194 / 18%), transparent 40%),
        radial-gradient(circle at 80% 90%, rgb(233 162 59 / 18%), transparent 40%),
        var(--paper);
    }
    .box {
      width: 100%;
      max-width: 400px;
      padding: 36px 28px;
      box-shadow: var(--shadow-lg);
    }
    .brand {
      display: inline-flex;
      margin-bottom: 16px;
    }
    h1 {
      font-size: 1.8rem;
    }
    .alert {
      margin-bottom: 16px;
    }
    .back {
      display: block;
      text-align: center;
      margin-top: 18px;
      font-size: 0.88rem;
      text-decoration: none;
    }
  `,
})
export class LoginPage {
  returnUrl = input<string>('/admin');
  private store = inject(Store);
  loading = this.store.selectSignal(authFeature.selectLoading);
  error = this.store.selectSignal(authFeature.selectError);

  form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  submit() {
    if (this.form.invalid) return;
    const { email, password } = this.form.getRawValue();
    this.store.dispatch(AuthActions.login({ email: email.trim(), password, returnUrl: this.returnUrl() || '/admin' }));
  }
}
