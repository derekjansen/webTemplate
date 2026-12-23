import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import type {
  DashboardSummary,
  Order,
  OrderConfirmation,
  OrderRequest,
  OrderRow,
  OrderStatus,
  Product,
  ProductInput,
  ShopSettings,
  SiteInfo,
  StaffUser,
} from './models';

/** All HTTP calls to the backend live here. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  // ----- public -----
  site() {
    return this.http.get<SiteInfo>('/api/site');
  }
  products() {
    return this.http.get<Product[]>('/api/products');
  }
  product(slug: string) {
    return this.http.get<{ product: Product; related: Product[] }>(`/api/products/${encodeURIComponent(slug)}`);
  }
  createOrder(body: OrderRequest) {
    return this.http.post<OrderConfirmation>('/api/orders', body);
  }

  // ----- auth -----
  login(email: string, password: string) {
    return this.http.post<StaffUser>('/api/auth/login', { email, password });
  }
  logout() {
    return this.http.post<void>('/api/auth/logout', {});
  }
  me() {
    return this.http.get<StaffUser>('/api/auth/me');
  }

  // ----- admin -----
  summary() {
    return this.http.get<DashboardSummary>('/api/admin/summary');
  }
  orders(status: string) {
    const params = status ? new HttpParams().set('status', status) : undefined;
    return this.http.get<OrderRow[]>('/api/admin/orders', { params });
  }
  order(id: string) {
    return this.http.get<Order>(`/api/admin/orders/${id}`);
  }
  changeStatus(id: string, status: OrderStatus, note = '') {
    return this.http.patch<Order>(`/api/admin/orders/${id}/status`, { status, note });
  }
  saveStaffNotes(id: string, staffNotes: string) {
    return this.http.patch<Order>(`/api/admin/orders/${id}/notes`, { staffNotes });
  }
  adminProducts() {
    return this.http.get<Product[]>('/api/admin/products');
  }
  createProduct(data: ProductInput) {
    return this.http.post<Product>('/api/admin/products', data);
  }
  updateProduct(id: string, data: Partial<ProductInput>) {
    return this.http.patch<Product>(`/api/admin/products/${id}`, data);
  }
  deleteProduct(id: string) {
    return this.http.delete<void>(`/api/admin/products/${id}`);
  }
  uploadImages(files: File[]) {
    const form = new FormData();
    for (const f of files) form.append('images', f);
    return this.http.post<{ urls: string[] }>('/api/admin/uploads', form);
  }
  shopSettings() {
    return this.http.get<ShopSettings>('/api/admin/settings');
  }
  saveShopSettings(settings: ShopSettings) {
    return this.http.put<ShopSettings>('/api/admin/settings', settings);
  }
}

/** Turns an HTTP error into a friendly message plus per-field messages from the server. */
export function apiError(err: unknown): { message: string; fields: Record<string, string | undefined> } {
  const fields: Record<string, string | undefined> = {};
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return { message: 'Could not reach the server. Check your connection and try again.', fields };
    const body = err.error as { error?: string; fields?: { path: string; message: string }[] } | null;
    for (const f of body?.fields ?? []) fields[f.path] = f.message;
    return { message: body?.error ?? `Something went wrong (${err.status})`, fields };
  }
  return { message: 'Something went wrong', fields };
}
