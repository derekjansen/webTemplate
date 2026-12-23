import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Store } from '@ngrx/store';
import { ApiService, apiError } from '../core/api.service';
import type { ProductInput } from '../core/models';
import { AdminActions, adminFeature } from '../state/admin.state';
import { authFeature } from '../state/auth.state';
import { siteFeature } from '../state/site.state';

@Component({
  selector: 'app-product-edit-page',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <a routerLink="/admin/products" class="back">← All products</a>
    <header class="head">
      <h1>{{ isNew() ? 'New product' : form.controls.name.value || 'Edit product' }}</h1>
      @if (!isNew() && existing(); as p) {
        <a [routerLink]="['/shop', p.slug]" target="_blank" class="btn btn-ghost btn-sm">View in shop ↗</a>
      }
    </header>

    @if (!isNew() && !existing()) {
      <div class="skeleton" style="height: 300px"></div>
    } @else {
      <form [formGroup]="form" (ngSubmit)="save()" novalidate class="cols">
        <div class="main">
          <section class="card panel">
            <div class="field">
              <label for="name">Name</label>
              <input id="name" class="input" formControlName="name" [class.invalid]="invalid('name')" />
              @if (invalid('name')) {
                <span class="error">Name is required</span>
              }
            </div>
            <div class="field">
              <label for="description">Description</label>
              <textarea id="description" class="textarea tall" formControlName="description"></textarea>
              <span class="hint">Leave a blank line between paragraphs.</span>
            </div>
          </section>

          <section class="card panel">
            <h3>Photos</h3>
            <p class="hint">The first photo is the main one. JPG, PNG or WebP, up to 8 MB each.</p>
            <div class="photos">
              @for (img of images(); track img; let i = $index; let first = $first; let last = $last) {
                <div class="photo">
                  <img [src]="img" alt="" />
                  @if (first) {
                    <span class="pill main-tag">Main</span>
                  }
                  <div class="photo-actions">
                    <button type="button" (click)="move(i, -1)" [disabled]="first" aria-label="Move left">←</button>
                    <button type="button" (click)="removeImage(i)" aria-label="Remove photo">✕</button>
                    <button type="button" (click)="move(i, 1)" [disabled]="last" aria-label="Move right">→</button>
                  </div>
                </div>
              }
              <label class="upload" [class.busy]="uploading()">
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple (change)="upload($event)" [disabled]="uploading()" />
                <span>{{ uploading() ? 'Uploading…' : '+ Add photos' }}</span>
              </label>
            </div>
            @if (uploadError()) {
              <div class="alert error">{{ uploadError() }}</div>
            }
          </section>
        </div>

        <aside class="side">
          <section class="card panel">
            <h3>Status</h3>
            <label class="check"><input type="checkbox" formControlName="active" /> Visible in the shop</label>
            <label class="check"><input type="checkbox" formControlName="featured" /> Featured on the home page</label>
          </section>

          <section class="card panel">
            <div class="field">
              <label for="category">Category</label>
              <select id="category" class="select" formControlName="category">
                @for (c of categories(); track c.slug) {
                  <option [value]="c.slug">{{ c.name }}</option>
                }
              </select>
            </div>
            <div class="two">
              <div class="field">
                <label for="price">Price ($)</label>
                <input id="price" class="input" formControlName="price" inputmode="decimal" [class.invalid]="invalid('price')" />
                @if (invalid('price')) {
                  <span class="error">Enter a price like 38.00</span>
                }
              </div>
              <div class="field">
                <label for="stock">In stock</label>
                <input id="stock" class="input" type="number" min="0" formControlName="stock" [class.invalid]="invalid('stock')" />
              </div>
            </div>
            <div class="field">
              <label for="sizes">Sizes <span class="muted">(optional)</span></label>
              <input id="sizes" class="input" formControlName="sizes" placeholder="XS, S, M, L, XL" />
              <span class="hint">Comma separated. Leave empty if there's no size choice.</span>
            </div>
            <div class="field">
              <label for="slug">URL name <span class="muted">(optional)</span></label>
              <input id="slug" class="input" formControlName="slug" placeholder="made from the name" />
              <span class="hint">Shows in the web address: /shop/{{ form.controls.slug.value || 'your-product' }}</span>
            </div>
          </section>

          <div class="buttons">
            <button type="submit" class="btn btn-primary btn-block" [disabled]="saving() || uploading()">
              {{ saving() ? 'Saving…' : isNew() ? 'Create product' : 'Save changes' }}
            </button>
            @if (!isNew() && isAdmin()) {
              <button type="button" class="btn btn-danger btn-block" (click)="remove()" [disabled]="saving()">Delete product</button>
            }
            @if (!isNew() && !isAdmin()) {
              <p class="hint">Only the owner can delete products. Untick "Visible" to hide it.</p>
            }
          </div>
        </aside>
      </form>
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
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 16px;
    }
    .head h1 {
      margin: 0;
      font-size: 1.8rem;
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
      margin-bottom: 8px;
    }
    .tall {
      min-height: 220px;
    }
    .hint {
      font-size: 0.8rem;
      color: var(--muted);
    }
    .two {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    .check {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 0;
      cursor: pointer;
    }
    .check input {
      width: 18px;
      height: 18px;
      accent-color: var(--blue-900);
    }
    .photos {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
      gap: 12px;
      margin: 12px 0;
    }
    .photo {
      position: relative;
      aspect-ratio: 1;
      border-radius: var(--radius-sm);
      overflow: hidden;
      background: #ece6da;
    }
    .photo img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .main-tag {
      position: absolute;
      top: 6px;
      left: 6px;
      background: #fff;
    }
    .photo-actions {
      position: absolute;
      inset: auto 0 0 0;
      display: flex;
      justify-content: space-between;
      padding: 6px;
      background: linear-gradient(transparent, rgb(0 0 0 / 55%));
    }
    .photo-actions button {
      width: 28px;
      height: 28px;
      border: 0;
      border-radius: 50%;
      background: rgb(255 255 255 / 92%);
      cursor: pointer;
      font-size: 0.8rem;
    }
    .photo-actions button:disabled {
      opacity: 0.35;
      cursor: default;
    }
    .upload {
      aspect-ratio: 1;
      border: 2px dashed var(--line);
      border-radius: var(--radius-sm);
      display: grid;
      place-items: center;
      cursor: pointer;
      color: var(--blue-700);
      font-weight: 600;
      font-size: 0.9rem;
      transition: all 0.2s;
    }
    .upload:hover {
      border-color: var(--blue-500);
      background: var(--blue-100);
    }
    .upload.busy {
      opacity: 0.6;
      cursor: wait;
    }
    .upload input {
      display: none;
    }
    .buttons {
      display: grid;
      gap: 10px;
    }
  `,
})
export class ProductEditPage {
  /** Route :id (missing on /admin/products/new). */
  id = input<string>();

  private store = inject(Store);
  private api = inject(ApiService);
  private products = this.store.selectSignal(adminFeature.selectProducts);
  saving = this.store.selectSignal(adminFeature.selectSaving);
  private site = this.store.selectSignal(siteFeature.selectSite);
  private user = this.store.selectSignal(authFeature.selectUser);
  categories = computed(() => this.site()?.categories ?? []);
  isAdmin = computed(() => this.user()?.role === 'admin');
  isNew = computed(() => !this.id());
  existing = computed(() => this.products().find((p) => p._id === this.id()) ?? null);

  images = signal<string[]>([]);
  uploading = signal(false);
  uploadError = signal<string | null>(null);

  form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(120)]],
    slug: [''],
    category: ['clothing', Validators.required],
    description: [''],
    price: ['', [Validators.required, Validators.pattern(/^\d{1,5}(\.\d{1,2})?$/)]],
    stock: [0, [Validators.required, Validators.min(0)]],
    sizes: [''],
    featured: [false],
    active: [true],
  });

  constructor() {
    if (this.products().length === 0) this.store.dispatch(AdminActions.loadProducts());

    // Fill the form when the product is available (or changes after saving).
    effect(() => {
      const p = this.existing();
      if (!p) return;
      untracked(() => {
        this.form.reset({
          name: p.name,
          slug: p.slug,
          category: p.category,
          description: p.description,
          price: (p.price / 100).toFixed(2),
          stock: p.stock,
          sizes: p.sizes.join(', '),
          featured: p.featured,
          active: p.active ?? true,
        });
        this.images.set([...p.images]);
      });
    });
  }

  invalid(name: 'name' | 'price' | 'stock') {
    const c = this.form.controls[name];
    return c.invalid && (c.touched || c.dirty);
  }

  upload(event: Event) {
    const inputEl = event.target as HTMLInputElement;
    const files = Array.from(inputEl.files ?? []);
    inputEl.value = '';
    if (!files.length) return;
    this.uploading.set(true);
    this.uploadError.set(null);
    this.api.uploadImages(files).subscribe({
      next: ({ urls }) => {
        this.images.update((list) => [...list, ...urls]);
        this.uploading.set(false);
      },
      error: (err) => {
        this.uploadError.set(apiError(err).message);
        this.uploading.set(false);
      },
    });
  }

  move(i: number, dir: -1 | 1) {
    this.images.update((list) => {
      const next = [...list];
      [next[i], next[i + dir]] = [next[i + dir], next[i]];
      return next;
    });
  }

  removeImage(i: number) {
    this.images.update((list) => list.filter((_, idx) => idx !== i));
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const data: ProductInput = {
      name: v.name.trim(),
      slug: v.slug.trim().toLowerCase(),
      category: v.category,
      description: v.description,
      price: Math.round(parseFloat(v.price) * 100),
      stock: Number(v.stock),
      sizes: v.sizes
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      featured: v.featured,
      active: v.active,
      images: this.images(),
    };
    this.store.dispatch(AdminActions.saveProduct({ id: this.id() ?? null, data }));
  }

  remove() {
    const p = this.existing();
    if (!p) return;
    if (!confirm(`Delete "${p.name}" permanently? Past orders keep their copy of it. To just hide it, untick "Visible" instead.`)) return;
    this.store.dispatch(AdminActions.deleteProduct({ id: p._id }));
  }
}
