import { Routes } from '@angular/router';
import { staffGuard } from './core/staff.guard';
import { PublicLayout } from './layout/public-layout';
import { HomePage } from './pages/home.page';

export const routes: Routes = [
  // ----- Staff area -----
  {
    path: 'admin/login',
    title: 'Staff login',
    loadComponent: () => import('./admin/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'admin',
    canActivate: [staffGuard],
    loadComponent: () => import('./admin/admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', title: 'Dashboard', loadComponent: () => import('./admin/dashboard.page').then((m) => m.DashboardPage) },
      { path: 'orders', title: 'Orders', loadComponent: () => import('./admin/orders.page').then((m) => m.OrdersPage) },
      { path: 'orders/:id', title: 'Order', loadComponent: () => import('./admin/order-detail.page').then((m) => m.OrderDetailPage) },
      { path: 'products', title: 'Products', loadComponent: () => import('./admin/products.page').then((m) => m.ProductsPage) },
      { path: 'products/new', title: 'New product', loadComponent: () => import('./admin/product-edit.page').then((m) => m.ProductEditPage) },
      { path: 'products/:id', title: 'Edit product', loadComponent: () => import('./admin/product-edit.page').then((m) => m.ProductEditPage) },
      { path: 'settings', title: 'Shop settings', loadComponent: () => import('./admin/settings.page').then((m) => m.SettingsPage) },
    ],
  },

  // ----- Public site -----
  {
    path: '',
    component: PublicLayout,
    children: [
      { path: '', component: HomePage },
      { path: 'shop', title: 'Shop', loadComponent: () => import('./pages/shop.page').then((m) => m.ShopPage) },
      { path: 'shop/:slug', title: 'Shop', loadComponent: () => import('./pages/product.page').then((m) => m.ProductPage) },
      { path: 'cart', title: 'Your cart', loadComponent: () => import('./pages/cart.page').then((m) => m.CartPage) },
      { path: 'checkout', title: 'Checkout', loadComponent: () => import('./pages/checkout.page').then((m) => m.CheckoutPage) },
      { path: 'order/:orderNumber', title: 'Order received', loadComponent: () => import('./pages/confirmation.page').then((m) => m.ConfirmationPage) },
      { path: '**', title: 'Page not found', loadComponent: () => import('./pages/not-found.page').then((m) => m.NotFoundPage) },
    ],
  },
];
