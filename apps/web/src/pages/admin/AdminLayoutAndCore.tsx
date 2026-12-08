import React, { useState } from 'react';
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  BarChart3,
  Boxes,
  CreditCard,
  FileText,
  FolderTree,
  Globe,
  Home,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Moon,
  Package,
  Settings,
  ShoppingBag,
  Sun,
  Tag,
  Truck,
  Users,
  Shield,
} from 'lucide-react';
import { useAuth, useLanguage, useTheme, useToast } from '../../contexts/AppContexts';
import { apiRequest } from '../../lib/api';
import { Logo } from '../../components/ui/Logo';
import { SEOHead } from '../../components/seo/SEOHead';
import { Alert, Badge, Button, Card, Input, Modal, Select } from '../../components/ui/Primitives';

const STAFF_ROLES = ['SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER'];

export const AdminLoginPage: React.FC = () => {
  const { login } = useAuth();
  const { locale } = useLanguage();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@spicora.example');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      if (!STAFF_ROLES.includes(user.role)) {
        setError('This account does not have administration permissions.');
        return;
      }
      navigate('/admin');
    } catch (err: any) {
      setError(err.message || 'Invalid credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#10291F] p-4">
      <SEOHead title="Admin Login" />
      <Card className="w-full max-w-md p-8 space-y-5">
        <div className="flex justify-center">
          <Logo variant="stacked" />
        </div>
        <h1 className="text-center font-display text-2xl font-bold text-[#183B2B]">Admin Portal</h1>
        {error && <Alert variant="error">{error}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Admin Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label="Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" loading={loading} className="w-full">Sign In to Admin</Button>
        </form>
        <div className="border-t border-[#E9DDC8] pt-3 text-center text-[11px] text-[#79563C]">
          {locale === 'ar' ? (
            <>
              جميع الحقوق محفوظة © 2026 | م. فادي سمير (ENG: Fadi Samir) —{' '}
              <a href="tel:+201285233725" className="font-semibold text-[#183B2B] hover:text-[#C99A36]">
                <span dir="ltr" className="inline-block">01285233725</span>
              </a>
            </>
          ) : (
            <>
              All Rights Reserved © 2026 | ENG: Fadi Samir —{' '}
              <a href="tel:+201285233725" className="font-semibold text-[#183B2B] hover:text-[#C99A36]">
                <span dir="ltr" className="inline-block">01285233725</span>
              </a>
            </>
          )}
        </div>
      </Card>
    </div>
  );
};

export const AdminLayout: React.FC = () => {
  const { user, loading, logout } = useAuth();
  const { toggleLocale, locale, t } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) return <div className="p-12 text-center">{t.common.loading}</div>;
  if (!user || !STAFF_ROLES.includes(user.role)) {
    return <Navigate to="/admin/login" replace />;
  }

  const nav = [
    { to: '/admin', label: t.admin.overview, icon: LayoutDashboard },
    { to: '/admin/products', label: t.admin.products, icon: Package },
    { to: '/admin/categories', label: t.admin.categories, icon: FolderTree },
    { to: '/admin/inventory', label: t.admin.inventory, icon: Boxes },
    { to: '/admin/orders', label: t.admin.orders, icon: ShoppingBag },
    { to: '/admin/customers', label: t.admin.customers, icon: Users },
    { to: '/admin/reviews', label: t.admin.reviews, icon: MessageSquare },
    { to: '/admin/coupons', label: t.admin.coupons, icon: Tag },
    { to: '/admin/homepage', label: t.admin.homepage, icon: Home },
    { to: '/admin/content', label: t.admin.content, icon: FileText },
    { to: '/admin/analytics', label: t.admin.analytics, icon: BarChart3 },
    { to: '/admin/shipping', label: t.admin.shipping, icon: Truck },
    { to: '/admin/payments', label: t.admin.payments, icon: CreditCard },
    { to: '/admin/settings', label: t.admin.settings, icon: Settings },
    { to: '/admin/users', label: t.admin.users, icon: Shield },
  ];

  return (
    <div className="flex min-h-screen bg-[#F8F5EE] text-[#10291F]">
      <aside className="hidden w-64 shrink-0 flex-col bg-[#10291F] text-[#E9DDC8] lg:flex">
        <div className="border-b border-[#E9DDC8]/10 p-5">
          <Logo tone="light" />
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {nav.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active ? 'bg-[#C99A36] text-[#10291F] font-semibold' : 'hover:bg-[#183B2B]'
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-[#E9DDC8]/10 p-4 space-y-2">
          <Link to="/" className="block text-xs text-[#C99A36] hover:underline">
            ← {t.admin.backToStore}
          </Link>
          <button
            onClick={async () => {
              await logout();
              navigate('/admin/login');
            }}
            className="flex items-center gap-2 text-xs text-red-300 hover:text-red-200 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" /> {t.auth.logout}
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col min-w-0">
        <header className="flex items-center justify-between border-b border-[#E9DDC8] bg-white px-6 py-3.5">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg font-bold text-[#183B2B]">{t.admin.portalTitle}</span>
            <Badge variant="forest">{user.role}</Badge>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="rounded-lg border border-[#E9DDC8] p-1.5 cursor-pointer"
              aria-label="Toggle Dark Mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-[#C99A36]" /> : <Moon className="h-4 w-4 text-[#183B2B]" />}
            </button>
            <button
              onClick={toggleLocale}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E9DDC8] px-2.5 py-1 text-xs font-semibold cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-[#C99A36]" />
              {locale === 'en' ? 'العربية' : 'EN'}
            </button>
            <span className="text-xs text-[#79563C] hidden sm:inline">{user.email}</span>
          </div>
        </header>
        {/* Mobile & Tablet Admin Navigation Bar */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-[#E9DDC8] bg-[#10291F] px-3 py-2 text-xs text-[#E9DDC8] lg:hidden">
          {nav.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium ${
                  active ? 'bg-[#C99A36] text-[#10291F] font-semibold' : 'bg-[#183B2B]/60'
                }`}
              >
                <item.icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
        <main className="flex-1 p-4 sm:p-6 overflow-x-auto">
          <Outlet />
        </main>
        <footer className="border-t border-[#E9DDC8] bg-white px-6 py-3 text-center text-xs text-[#79563C]">
          {locale === 'ar' ? (
            <>
              جميع الحقوق محفوظة © 2026 | م. فادي سمير (ENG: Fadi Samir) —{' '}
              <a href="tel:+201285233725" className="font-semibold text-[#183B2B] hover:text-[#C99A36]">
                <span dir="ltr" className="inline-block">01285233725</span>
              </a>
            </>
          ) : (
            <>
              All Rights Reserved © 2026 | ENG: Fadi Samir —{' '}
              <a href="tel:+201285233725" className="font-semibold text-[#183B2B] hover:text-[#C99A36]">
                <span dir="ltr" className="inline-block">01285233725</span>
              </a>
            </>
          )}
        </footer>
      </div>
    </div>
  );
};

// 1. Overview
export const AdminOverviewPage: React.FC = () => {
  const { formatPrice, locale, t } = useLanguage();
  const { data } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await apiRequest<any>('/admin/overview')).data,
  });

  if (!data) return <div>{t.common.loading}</div>;

  const maxRev = Math.max(1, ...(data.salesSeries ?? []).map((d: any) => d.revenueEgp));

  return (
    <div className="space-y-6">
      <SEOHead title={t.admin.overview} />
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">{t.admin.overview}</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total Revenue', val: formatPrice(data.totalRevenueEgp) },
          { label: 'Monthly Revenue', val: formatPrice(data.monthlyRevenueEgp ?? 0) },
          { label: 'Avg Order Value', val: formatPrice(data.averageOrderValueEgp ?? 0) },
          { label: 'Total Orders', val: data.totalOrders },
          { label: 'Pending Orders', val: data.pendingOrders },
          { label: 'Customers', val: data.totalCustomers },
          { label: 'Products', val: data.totalProducts },
          { label: 'Low Stock Alerts', val: data.lowStockCount },
        ].map((kpi) => (
          <Card key={kpi.label} className="p-4">
            <div className="text-xs text-[#79563C]">{kpi.label}</div>
            <div className="mt-1 text-xl font-bold text-[#183B2B] tabular-nums">{kpi.val}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold text-[#183B2B]">Sales Analytics (Recent Days)</h2>
          <div className="mt-4 flex h-44 items-end gap-2">
            {(data.salesSeries ?? []).length === 0 ? (
              <p className="text-xs text-[#79563C]">No order revenue recorded yet.</p>
            ) : (
              data.salesSeries.map((pt: any) => (
                <div key={pt.date} className="flex flex-1 flex-col items-center gap-1">
                  <div
                    className="w-full rounded-t bg-[#183B2B]"
                    style={{ height: `${Math.max(8, (pt.revenueEgp / maxRev) * 140)}px` }}
                    title={`${pt.date}: ${formatPrice(pt.revenueEgp)}`}
                  />
                  <span className="text-[10px] text-[#79563C]">{pt.date.slice(5)}</span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-display text-lg font-semibold text-[#183B2B]">Low Stock Products</h2>
          <div className="mt-3 space-y-2 max-h-48 overflow-y-auto text-sm">
            {(data.lowStockItems ?? []).length === 0 ? (
              <p className="text-xs text-emerald-700">All variants are above low-stock thresholds.</p>
            ) : (
              data.lowStockItems.map((item: any) => (
                <div key={item.inventoryId} className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2">
                  <span>{item.productNameEn} ({item.weightLabelEn})</span>
                  <Badge variant="warning">{item.quantity} left</Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="font-display text-lg font-semibold text-[#183B2B]">{t.admin.bestSelling}</h2>
        <div className="mt-3 space-y-2 text-sm">
          {(data.bestSellingProducts ?? []).length === 0 ? (
            <p className="text-xs text-[#79563C]">No product sales recorded yet.</p>
          ) : (
            data.bestSellingProducts.map((bp: any) => (
              <div key={bp.sku} className="flex items-center justify-between rounded-lg border border-[#E9DDC8] px-3 py-2">
                <div>
                  <span className="font-semibold text-[#183B2B]">{locale === 'ar' ? bp.nameAr : bp.nameEn}</span>
                  <span className="ms-2 font-mono text-xs text-[#79563C]">{bp.sku}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="beige">{bp.unitsSold} sold</Badge>
                  <span className="font-bold text-[#183B2B] tabular-nums">{formatPrice(bp.revenueEgp)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="font-display text-lg font-semibold text-[#183B2B]">Recent Orders</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead>
              <tr className="border-b border-[#E9DDC8] text-xs text-[#79563C]">
                <th className="py-2 text-start">Order #</th>
                <th className="py-2 text-start">Customer</th>
                <th className="py-2 text-start">Status</th>
                <th className="py-2 text-start">Payment</th>
                <th className="py-2 text-end">Total</th>
              </tr>
            </thead>
            <tbody>
              {(data.recentOrders ?? []).map((o: any) => (
                <tr key={o.id} className="border-b border-[#E9DDC8]/50">
                  <td className="py-2.5 font-mono font-semibold">{o.orderNumber}</td>
                  <td className="py-2.5">{o.customerName}</td>
                  <td className="py-2.5"><Badge variant="gold">{o.status}</Badge></td>
                  <td className="py-2.5"><Badge variant="beige">{o.paymentStatus}</Badge></td>
                  <td className="py-2.5 text-end font-semibold tabular-nums">{formatPrice(Number(o.totalEgp))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

// 2. Products Management
export const AdminProductsPage: React.FC = () => {
  const { notify } = useToast();
  const { formatPrice, t } = useLanguage();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    slug: '',
    skuPrefix: '',
    categoryId: '',
    nameEn: '',
    nameAr: '',
    descriptionEn: '',
    descriptionAr: '',
    imageUrl: '',
    priceEgp: 65,
    weightGrams: 100,
    stockQuantity: 50,
  });

  const { data: products, refetch } = useQuery({
    queryKey: ['admin-products'],
    queryFn: async () => (await apiRequest<any[]>('/admin/products')).data,
  });

  const { data: categories } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => (await apiRequest<any[]>('/admin/categories')).data,
  });

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await apiRequest<{ url: string }>('/admin/upload', {
        method: 'POST',
        body: fd,
      });
      setForm((prev) => ({ ...prev, imageUrl: data.url }));
      notify('Image uploaded');
    } catch (err: any) {
      notify(err.message || 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          slug: form.slug,
          skuPrefix: form.skuPrefix,
          categoryId: form.categoryId || categories?.[0]?.id,
          nameEn: form.nameEn,
          nameAr: form.nameAr,
          descriptionEn: form.descriptionEn,
          descriptionAr: form.descriptionAr,
          imageUrl: form.imageUrl || undefined,
          variants: [
            {
              sku: `${form.skuPrefix.toUpperCase()}-${form.weightGrams}G`,
              weightGrams: Number(form.weightGrams),
              weightLabelEn: `${form.weightGrams}g`,
              weightLabelAr: `${form.weightGrams} جم`,
              priceEgp: Number(form.priceEgp),
              stockQuantity: Number(form.stockQuantity),
            },
          ],
        }),
      });
      setModalOpen(false);
      refetch();
      notify('Product created');
    } catch (err: any) {
      notify(err.message || 'Failed to create product', 'error');
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    try {
      await apiRequest(`/admin/products/${editingProduct.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: editingProduct.status,
          discountPercent: Number(editingProduct.discountPercent),
          isFeatured: Boolean(editingProduct.isFeatured),
          isBestSeller: Boolean(editingProduct.isBestSeller),
          nameEn: editingProduct.nameEn,
          nameAr: editingProduct.nameAr,
          descriptionEn: editingProduct.descriptionEn,
          descriptionAr: editingProduct.descriptionAr,
        }),
      });
      setEditingProduct(null);
      refetch();
      notify('Product updated');
    } catch (err: any) {
      notify(err.message || 'Failed to update product', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold text-[#183B2B]">{t.admin.products}</h1>
        <Button onClick={() => setModalOpen(true)}>+ Add Product</Button>
      </div>

      <Card className="p-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E9DDC8] text-xs text-[#79563C]">
              <th className="py-2 text-start">SKU</th>
              <th className="py-2 text-start">Product (EN / AR)</th>
              <th className="py-2 text-start">Category</th>
              <th className="py-2 text-start">Price</th>
              <th className="py-2 text-start">Status</th>
              <th className="py-2 text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(products ?? []).map((p) => {
              const en = p.translations?.find((t: any) => t.locale === 'en');
              const ar = p.translations?.find((t: any) => t.locale === 'ar');
              const cat = p.category?.translations?.find((t: any) => t.locale === 'en')?.name;
              return (
                <tr key={p.id} className="border-b border-[#E9DDC8]/50">
                  <td className="py-2.5 font-mono text-xs">{p.skuPrefix}</td>
                  <td className="py-2.5">
                    <div className="font-semibold text-[#183B2B]">{en?.name}</div>
                    <div className="text-xs text-[#79563C]">{ar?.name}</div>
                  </td>
                  <td className="py-2.5 text-xs">{cat}</td>
                  <td className="py-2.5 tabular-nums">{p.variants?.[0] ? formatPrice(Number(p.variants[0].priceEgp)) : '—'}</td>
                  <td className="py-2.5">
                    <Badge variant={p.status === 'ACTIVE' ? 'success' : 'beige'}>{p.status}</Badge>
                    {p.isDemo && <Badge variant="warning" className="ms-1">DEMO</Badge>}
                  </td>
                  <td className="py-2.5 text-end space-x-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setEditingProduct({
                          id: p.id,
                          status: p.status,
                          discountPercent: Number(p.discountPercent),
                          isFeatured: p.isFeatured,
                          isBestSeller: p.isBestSeller,
                          nameEn: en?.name ?? '',
                          nameAr: ar?.name ?? '',
                          descriptionEn: en?.description ?? '',
                          descriptionAr: ar?.description ?? '',
                        })
                      }
                    >
                      {t.common.edit}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await apiRequest(`/admin/products/${p.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ isDemo: !p.isDemo }),
                        });
                        refetch();
                      }}
                    >
                      {p.isDemo ? 'Approve' : 'Mark Demo'}
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={async () => {
                        if (!window.confirm(t.admin.confirmDelete)) return;
                        await apiRequest(`/admin/products/${p.id}`, { method: 'DELETE' });
                        refetch();
                      }}
                    >
                      {t.common.delete}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Product">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Slug" required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            <Input label="SKU Prefix" required value={form.skuPrefix} onChange={(e) => setForm({ ...form, skuPrefix: e.target.value })} />
          </div>
          <Select label="Category" value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })}>
            {(categories ?? []).map((c) => (
              <option key={c.id} value={c.id}>{c.translations?.find((t: any) => t.locale === 'en')?.name}</option>
            ))}
          </Select>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input label="Name (EN)" required value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
            <Input label="Name (AR)" required value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
          </div>
          <Input label="Description (EN)" required value={form.descriptionEn} onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })} />
          <Input label="Description (AR)" required value={form.descriptionAr} onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })} />
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#183B2B]">Product Image (Upload or URL)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
              className="text-xs"
            />
            {uploading && <span className="ms-2 text-xs text-[#79563C]">Uploading...</span>}
            {form.imageUrl && <div className="mt-1 text-xs text-emerald-700">{form.imageUrl}</div>}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Weight (g)" type="number" value={form.weightGrams} onChange={(e) => setForm({ ...form, weightGrams: Number(e.target.value) })} />
            <Input label="Price (EGP)" type="number" value={form.priceEgp} onChange={(e) => setForm({ ...form, priceEgp: Number(e.target.value) })} />
            <Input label="Stock" type="number" value={form.stockQuantity} onChange={(e) => setForm({ ...form, stockQuantity: Number(e.target.value) })} />
          </div>
          <Button type="submit" className="w-full">Save Product</Button>
        </form>
      </Modal>

      <Modal open={Boolean(editingProduct)} onClose={() => setEditingProduct(null)} title="Edit Product">
        {editingProduct && (
          <form onSubmit={handleUpdate} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Status"
                value={editingProduct.status}
                onChange={(e) => setEditingProduct({ ...editingProduct, status: e.target.value })}
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="DRAFT">DRAFT</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </Select>
              <Input
                label="Discount %"
                type="number"
                min={0}
                max={90}
                value={editingProduct.discountPercent}
                onChange={(e) => setEditingProduct({ ...editingProduct, discountPercent: Number(e.target.value) })}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input label="Name (EN)" value={editingProduct.nameEn} onChange={(e) => setEditingProduct({ ...editingProduct, nameEn: e.target.value })} />
              <Input label="Name (AR)" value={editingProduct.nameAr} onChange={(e) => setEditingProduct({ ...editingProduct, nameAr: e.target.value })} />
            </div>
            <Input label="Description (EN)" value={editingProduct.descriptionEn} onChange={(e) => setEditingProduct({ ...editingProduct, descriptionEn: e.target.value })} />
            <Input label="Description (AR)" value={editingProduct.descriptionAr} onChange={(e) => setEditingProduct({ ...editingProduct, descriptionAr: e.target.value })} />
            <div className="flex gap-4 pt-1 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.isFeatured}
                  onChange={(e) => setEditingProduct({ ...editingProduct, isFeatured: e.target.checked })}
                />
                <span>Featured</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingProduct.isBestSeller}
                  onChange={(e) => setEditingProduct({ ...editingProduct, isBestSeller: e.target.checked })}
                />
                <span>Best Seller</span>
              </label>
            </div>
            <Button type="submit" className="w-full">{t.common.save}</Button>
          </form>
        )}
      </Modal>
    </div>
  );
};
