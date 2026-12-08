import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, CartProvider, LanguageProvider, ThemeProvider, ToastProvider } from './contexts/AppContexts';
import { StoreLayout } from './components/layout/StoreLayout';

import { HomePage } from './pages/public/HomePage';
import { ShopPage } from './pages/public/ShopPage';
import { ProductDetailsPage } from './pages/public/ProductDetailsPage';
import { CartPage, CheckoutPage, OrderTrackingPage, WishlistPage } from './pages/public/CartCheckoutPages';
import {
  CategoriesPage,
  CmsPage,
  ContactPage,
  FAQPage,
  NotFoundPage,
  RecipeCornerPage,
  SpiceFinderPage,
} from './pages/public/InfoAndExtraPages';
import {
  AccountLayout,
  ForgotPasswordPage,
  LoginPage,
  MyAccountOverview,
  MyAddressesPage,
  MyOrderDetailsPage,
  MyOrdersPage,
  MyProfilePage,
  RegisterPage,
  ResetPasswordPage,
} from './pages/account/AccountPages';
import { AdminLayout, AdminLoginPage, AdminOverviewPage, AdminProductsPage } from './pages/admin/AdminLayoutAndCore';
import {
  AdminCategoriesPage,
  AdminContentPage,
  AdminCouponsPage,
  AdminCustomersPage,
  AdminHomepagePage,
  AdminInventoryPage,
  AdminOrdersPage,
  AdminPaymentsPage,
  AdminReviewsPage,
  AdminSettingsPage,
  AdminShippingPage,
  AdminUsersPage,
} from './pages/admin/AdminExtraSections';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, search]);
  return null;
}

export function App() {
  const RouterComp = import.meta.env.VITE_STATIC_DEMO === 'true' ? HashRouter : BrowserRouter;
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LanguageProvider>
          <ToastProvider>
            <AuthProvider>
              <CartProvider>
                <RouterComp>
                  <ScrollToTop />
                <Suspense fallback={<div className="p-12 text-center">Loading...</div>}>
                  <Routes>
                    {/* Admin Routes (Separate UI) */}
                    <Route path="/admin/login" element={<AdminLoginPage />} />
                    <Route path="/admin" element={<AdminLayout />}>
                      <Route index element={<AdminOverviewPage />} />
                      <Route path="products" element={<AdminProductsPage />} />
                      <Route path="categories" element={<AdminCategoriesPage />} />
                      <Route path="inventory" element={<AdminInventoryPage />} />
                      <Route path="orders" element={<AdminOrdersPage />} />
                      <Route path="customers" element={<AdminCustomersPage />} />
                      <Route path="reviews" element={<AdminReviewsPage />} />
                      <Route path="coupons" element={<AdminCouponsPage />} />
                      <Route path="homepage" element={<AdminHomepagePage />} />
                      <Route path="content" element={<AdminContentPage />} />
                      <Route path="analytics" element={<AdminOverviewPage />} />
                      <Route path="shipping" element={<AdminShippingPage />} />
                      <Route path="payments" element={<AdminPaymentsPage />} />
                      <Route path="settings" element={<AdminSettingsPage />} />
                      <Route path="users" element={<AdminUsersPage />} />
                    </Route>

                    {/* Public & Customer Storefront Routes */}
                    <Route
                      path="*"
                      element={
                        <StoreLayout>
                          <Routes>
                            <Route path="/" element={<HomePage />} />
                            <Route path="/shop" element={<ShopPage />} />
                            <Route path="/products" element={<ShopPage />} />
                            <Route path="/search" element={<ShopPage />} />
                            <Route path="/categories" element={<CategoriesPage />} />
                            <Route path="/categories/:slug" element={<ShopPage />} />
                            <Route path="/products/:slug" element={<ProductDetailsPage />} />
                            <Route path="/product/:slug" element={<ProductDetailsPage />} />

                            <Route path="/about" element={<CmsPage slug="about" />} />
                            <Route path="/story" element={<CmsPage slug="story" />} />
                            <Route path="/manufacturing" element={<CmsPage slug="manufacturing" />} />
                            <Route path="/quality" element={<CmsPage slug="quality" />} />
                            <Route path="/ingredients" element={<CmsPage slug="ingredients" />} />
                            <Route path="/privacy-policy" element={<CmsPage slug="privacy-policy" />} />
                            <Route path="/terms" element={<CmsPage slug="terms" />} />
                            <Route path="/shipping-returns" element={<CmsPage slug="shipping-returns" />} />

                            <Route path="/contact" element={<ContactPage />} />
                            <Route path="/faq" element={<FAQPage />} />
                            <Route path="/cart" element={<CartPage />} />
                            <Route path="/checkout" element={<CheckoutPage />} />
                            <Route path="/wishlist" element={<WishlistPage />} />
                            <Route path="/track-order" element={<OrderTrackingPage />} />
                            <Route path="/recipes" element={<RecipeCornerPage />} />
                            <Route path="/spice-finder" element={<SpiceFinderPage />} />

                            {/* Customer Auth & Dashboard */}
                            <Route path="/login" element={<LoginPage />} />
                            <Route path="/register" element={<RegisterPage />} />
                            <Route path="/account/login" element={<LoginPage />} />
                            <Route path="/account/register" element={<RegisterPage />} />
                            <Route path="/account/forgot-password" element={<ForgotPasswordPage />} />
                            <Route path="/account/reset-password" element={<ResetPasswordPage />} />
                            <Route path="/account" element={<AccountLayout />}>
                              <Route index element={<MyAccountOverview />} />
                              <Route path="profile" element={<MyProfilePage />} />
                              <Route path="addresses" element={<MyAddressesPage />} />
                              <Route path="orders" element={<MyOrdersPage />} />
                              <Route path="orders/:orderNumber" element={<MyOrderDetailsPage />} />
                              <Route path="wishlist" element={<WishlistPage />} />
                            </Route>

                            <Route path="*" element={<NotFoundPage />} />
                          </Routes>
                        </StoreLayout>
                      }
                    />
                  </Routes>
                </Suspense>
                </RouterComp>
              </CartProvider>
            </AuthProvider>
          </ToastProvider>
        </LanguageProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
