import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLanguage, useToast } from '../../contexts/AppContexts';
import { apiRequest } from '../../lib/api';
import { Alert, Badge, Button, Card, Input, Modal, Select, Textarea } from '../../components/ui/Primitives';

// 3. Categories Management
export const AdminCategoriesPage: React.FC = () => {
  const { notify } = useToast();
  const [form, setForm] = useState({ slug: '', nameEn: '', nameAr: '', sortOrder: 1 });
  const { data: categories, refetch } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => (await apiRequest<any[]>('/admin/categories')).data,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/admin/categories', { method: 'POST', body: JSON.stringify(form) });
    setForm({ slug: '', nameEn: '', nameAr: '', sortOrder: 1 });
    refetch();
    notify('Category created');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">Categories Management</h1>
      <Card className="p-5">
        <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-4 items-end">
          <Input label="Slug" required value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
          <Input label="Name (EN)" required value={form.nameEn} onChange={(e) => setForm({ ...form, nameEn: e.target.value })} />
          <Input label="Name (AR)" required value={form.nameAr} onChange={(e) => setForm({ ...form, nameAr: e.target.value })} />
          <Button type="submit">Add Category</Button>
        </form>
      </Card>
      <Card className="p-4">
        {(categories ?? []).map((c) => (
          <div key={c.id} className="flex items-center justify-between border-b border-[#E9DDC8]/50 py-3">
            <div>
              <span className="font-semibold text-[#183B2B]">
                {c.translations?.find((t: any) => t.locale === 'en')?.name} / {c.translations?.find((t: any) => t.locale === 'ar')?.name}
              </span>
              <span className="ms-2 text-xs text-[#79563C]">({c._count?.products ?? 0} products)</span>
            </div>
            <Button
              size="sm"
              variant="danger"
              onClick={async () => {
                await apiRequest(`/admin/categories/${c.id}`, { method: 'DELETE' });
                refetch();
              }}
            >
              Delete
            </Button>
          </div>
        ))}
      </Card>
    </div>
  );
};

// 4. Inventory Management
export const AdminInventoryPage: React.FC = () => {
  const { notify } = useToast();
  const { data: items, refetch } = useQuery({
    queryKey: ['admin-inventory'],
    queryFn: async () => (await apiRequest<any[]>('/admin/inventory')).data,
  });

  const adjustStock = async (variantId: string, quantity: number) => {
    await apiRequest(`/admin/inventory/${variantId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity, reason: 'Manual admin stock update' }),
    });
    refetch();
    notify('Stock updated');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">Inventory Management</h1>
      <Card className="p-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E9DDC8] text-xs text-[#79563C]">
              <th className="py-2 text-start">SKU</th>
              <th className="py-2 text-start">Product</th>
              <th className="py-2 text-start">Weight</th>
              <th className="py-2 text-start">Stock</th>
              <th className="py-2 text-end">Quick Adjust</th>
            </tr>
          </thead>
          <tbody>
            {(items ?? []).map((inv) => (
              <tr key={inv.id} className="border-b border-[#E9DDC8]/50">
                <td className="py-2 font-mono text-xs">{inv.variant.sku}</td>
                <td className="py-2">{inv.variant.product.translations?.find((t: any) => t.locale === 'en')?.name}</td>
                <td className="py-2">{inv.variant.weightLabelEn}</td>
                <td className="py-2">
                  <Badge variant={inv.quantity <= inv.lowStockThreshold ? 'warning' : 'success'}>
                    {inv.quantity}
                  </Badge>
                </td>
                <td className="py-2 text-end space-x-2">
                  <Button size="sm" variant="outline" onClick={() => adjustStock(inv.variantId, inv.quantity + 10)}>+10</Button>
                  <Button size="sm" variant="outline" onClick={() => adjustStock(inv.variantId, Math.max(0, inv.quantity - 5))}>-5</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

// 5. Orders Management
export const AdminOrdersPage: React.FC = () => {
  const { notify } = useToast();
  const { formatPrice, t, locale } = useLanguage();
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const { data: orders, refetch } = useQuery({
    queryKey: ['admin-orders', statusFilter],
    queryFn: async () => (await apiRequest<any[]>(`/admin/orders${statusFilter ? `?status=${statusFilter}` : ''}`)).data,
  });

  const updateStatus = async (id: string, status: string) => {
    await apiRequest(`/admin/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    refetch();
    notify('Order status updated');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-[#183B2B]">{t.admin.orders}</h1>
        <div className="flex items-center gap-3">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-48">
            <option value="">All Statuses</option>
            {['PENDING_CONFIRMATION', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
          <a href="/api/admin/orders/export/csv" target="_blank" rel="noreferrer">
            <Button variant="outline">Export CSV</Button>
          </a>
        </div>
      </div>

      <Card className="p-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E9DDC8] text-xs text-[#79563C]">
              <th className="py-2 text-start">Order #</th>
              <th className="py-2 text-start">Customer</th>
              <th className="py-2 text-start">Governorate</th>
              <th className="py-2 text-start">Total</th>
              <th className="py-2 text-start">Payment</th>
              <th className="py-2 text-start">Status</th>
              <th className="py-2 text-end">Invoice</th>
            </tr>
          </thead>
          <tbody>
            {(orders ?? []).map((o) => (
              <tr key={o.id} className="border-b border-[#E9DDC8]/50">
                <td className="py-2.5 font-mono font-semibold">{o.orderNumber}</td>
                <td className="py-2.5">
                  <div>{o.customerName}</div>
                  <div className="text-xs text-[#79563C]">{o.customerPhone}</div>
                </td>
                <td className="py-2.5">{o.shippingGovernorate}</td>
                <td className="py-2.5 font-semibold tabular-nums">{formatPrice(Number(o.totalEgp))}</td>
                <td className="py-2.5">
                  <Badge variant="beige">{o.paymentMethod}</Badge>
                  <Badge variant={o.paymentStatus === 'PAID' ? 'success' : 'warning'} className="ms-1">
                    {o.paymentStatus}
                  </Badge>
                </td>
                <td className="py-2.5">
                  <select
                    value={o.status}
                    onChange={(e) => updateStatus(o.id, e.target.value)}
                    className="rounded-lg border border-[#E9DDC8] px-2 py-1 text-xs"
                  >
                    {['PENDING_CONFIRMATION', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </td>
                <td className="py-2.5 text-end">
                  <Button size="sm" variant="outline" onClick={() => setSelectedOrder(o)}>
                    {t.admin.viewOrder}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `${t.admin.viewOrder} — ${selectedOrder.orderNumber}` : ''}
        maxWidth="max-w-2xl"
      >
        {selectedOrder && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl border border-[#E9DDC8] bg-white p-4">
              <div className="flex justify-between">
                <div>
                  <div className="font-display text-lg font-bold text-[#183B2B]">SPICORA</div>
                  <div className="text-xs text-[#79563C]">{t.tagline}</div>
                </div>
                <div className="text-end text-xs">
                  <div className="font-mono font-bold">{selectedOrder.orderNumber}</div>
                  <div>{new Date(selectedOrder.createdAt).toLocaleString()}</div>
                </div>
              </div>
              <div className="mt-4 border-t border-[#E9DDC8] pt-3 text-xs space-y-1">
                <div><strong>Customer:</strong> {selectedOrder.customerName} ({selectedOrder.customerPhone})</div>
                <div><strong>Email:</strong> {selectedOrder.customerEmail}</div>
                <div><strong>Address:</strong> {selectedOrder.shippingGovernorate}, {selectedOrder.shippingCity} — {selectedOrder.shippingAddress}</div>
              </div>
              <table className="mt-4 w-full text-xs">
                <thead>
                  <tr className="border-b border-[#E9DDC8] text-[#79563C]">
                    <th className="py-1.5 text-start">Item</th>
                    <th className="py-1.5 text-center">Qty</th>
                    <th className="py-1.5 text-end">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items?.map((i: any) => (
                    <tr key={i.id} className="border-b border-[#E9DDC8]/40">
                      <td className="py-1.5">{locale === 'ar' ? i.productNameAr : i.productNameEn} ({i.weightLabelEn})</td>
                      <td className="py-1.5 text-center">{i.quantity}</td>
                      <td className="py-1.5 text-end tabular-nums">{formatPrice(Number(i.totalPriceEgp))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-3 space-y-1 text-end text-xs">
                <div>Subtotal: {formatPrice(Number(selectedOrder.subtotalEgp))}</div>
                <div>Discount: -{formatPrice(Number(selectedOrder.discountEgp))}</div>
                <div>Shipping: {formatPrice(Number(selectedOrder.shippingFeeEgp))}</div>
                <div className="text-base font-bold text-[#183B2B]">Total: {formatPrice(Number(selectedOrder.totalEgp))}</div>
              </div>
            </div>
            <div className="flex justify-end gap-2 print:hidden">
              <Button onClick={() => window.print()}>{t.admin.printInvoice}</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

// 6. Customers
export const AdminCustomersPage: React.FC = () => {
  const { notify } = useToast();
  const { formatPrice, t } = useLanguage();
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const { data: customers, refetch } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: async () => (await apiRequest<any[]>('/admin/customers')).data,
  });

  const openDetails = async (id: string) => {
    const { data } = await apiRequest<any>(`/admin/customers/${id}`);
    setSelectedCustomer(data);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    await apiRequest(`/admin/customers/${selectedCustomer.id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        fullName: selectedCustomer.fullName,
        phone: selectedCustomer.phone,
        isActive: selectedCustomer.isActive,
      }),
    });
    setSelectedCustomer(null);
    refetch();
    notify('Customer updated');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">{t.admin.customers}</h1>
      <Card className="p-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E9DDC8] text-xs text-[#79563C]">
              <th className="py-2 text-start">Name</th>
              <th className="py-2 text-start">Email</th>
              <th className="py-2 text-start">Phone</th>
              <th className="py-2 text-start">Status</th>
              <th className="py-2 text-end">Orders</th>
              <th className="py-2 text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(customers ?? []).map((c) => (
              <tr key={c.id} className="border-b border-[#E9DDC8]/50">
                <td className="py-2.5 font-semibold">{c.fullName}</td>
                <td className="py-2.5">{c.email}</td>
                <td className="py-2.5">{c.phone || '—'}</td>
                <td className="py-2.5">
                  <Badge variant={c.isActive ? 'success' : 'danger'}>{c.isActive ? 'Active' : 'Disabled'}</Badge>
                </td>
                <td className="py-2.5 text-end tabular-nums">{c._count?.orders ?? 0}</td>
                <td className="py-2.5 text-end">
                  <Button size="sm" variant="outline" onClick={() => openDetails(c.id)}>
                    {t.common.edit}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Modal open={Boolean(selectedCustomer)} onClose={() => setSelectedCustomer(null)} title="Customer Details & History" maxWidth="max-w-xl">
        {selectedCustomer && (
          <div className="space-y-4 text-sm">
            <form onSubmit={handleSaveCustomer} className="space-y-3">
              <Input
                label="Full Name"
                value={selectedCustomer.fullName}
                onChange={(e) => setSelectedCustomer({ ...selectedCustomer, fullName: e.target.value })}
              />
              <Input
                label="Phone"
                value={selectedCustomer.phone || ''}
                onChange={(e) => setSelectedCustomer({ ...selectedCustomer, phone: e.target.value })}
              />
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedCustomer.isActive}
                  onChange={(e) => setSelectedCustomer({ ...selectedCustomer, isActive: e.target.checked })}
                />
                <span>Account Active</span>
              </label>
              <Button type="submit" size="sm">{t.common.save}</Button>
            </form>

            <div className="border-t border-[#E9DDC8] pt-3">
              <h3 className="font-semibold text-[#183B2B]">Order History</h3>
              <div className="mt-2 space-y-2 max-h-48 overflow-y-auto">
                {(selectedCustomer.orders ?? []).length === 0 ? (
                  <p className="text-xs text-[#79563C]">No orders yet.</p>
                ) : (
                  selectedCustomer.orders.map((o: any) => (
                    <div key={o.id} className="flex justify-between rounded-lg border border-[#E9DDC8] px-3 py-2 text-xs">
                      <span className="font-mono font-semibold">{o.orderNumber}</span>
                      <Badge variant="gold">{o.status}</Badge>
                      <span className="tabular-nums font-semibold">{formatPrice(Number(o.totalEgp))}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

// 7. Reviews Moderation
export const AdminReviewsPage: React.FC = () => {
  const { notify } = useToast();
  const { data: reviews, refetch } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: async () => (await apiRequest<any[]>('/admin/reviews')).data,
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">Reviews Management</h1>
      <div className="space-y-3">
        {(reviews ?? []).map((r) => (
          <Card key={r.id} className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div>
              <div className="font-semibold text-[#183B2B]">{r.authorName} — {r.rating}★</div>
              <div className="text-xs text-[#79563C]">{r.comment}</div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={r.isApproved ? 'success' : 'warning'}>{r.isApproved ? 'Approved' : 'Pending'}</Badge>
              <Button
                size="sm"
                variant="outline"
                onClick={async () => {
                  await apiRequest(`/admin/reviews/${r.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ isApproved: !r.isApproved }),
                  });
                  refetch();
                  notify('Review updated');
                }}
              >
                {r.isApproved ? 'Hide' : 'Approve'}
              </Button>
              <Button
                size="sm"
                variant="danger"
                onClick={async () => {
                  await apiRequest(`/admin/reviews/${r.id}`, { method: 'DELETE' });
                  refetch();
                }}
              >
                Delete
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

// 8. Coupons Management
export const AdminCouponsPage: React.FC = () => {
  const { notify } = useToast();
  const [form, setForm] = useState({ code: '', type: 'PERCENTAGE', value: 10, minOrderEgp: 200 });
  const { data: coupons, refetch } = useQuery({
    queryKey: ['admin-coupons'],
    queryFn: async () => (await apiRequest<any[]>('/admin/coupons')).data,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/admin/coupons', {
      method: 'POST',
      body: JSON.stringify({ ...form, value: Number(form.value), minOrderEgp: Number(form.minOrderEgp) }),
    });
    setForm({ code: '', type: 'PERCENTAGE', value: 10, minOrderEgp: 200 });
    refetch();
    notify('Coupon created');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">Coupons Management</h1>
      <Card className="p-5">
        <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-5 items-end">
          <Input label="Code" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <Select label="Type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
            <option value="PERCENTAGE">Percentage</option>
            <option value="FIXED">Fixed EGP</option>
          </Select>
          <Input label="Value" type="number" required value={form.value} onChange={(e) => setForm({ ...form, value: Number(e.target.value) })} />
          <Input label="Min Order (EGP)" type="number" value={form.minOrderEgp} onChange={(e) => setForm({ ...form, minOrderEgp: Number(e.target.value) })} />
          <Button type="submit">Create Coupon</Button>
        </form>
      </Card>
      <Card className="p-4">
        {(coupons ?? []).map((c) => (
          <div key={c.id} className="flex items-center justify-between border-b border-[#E9DDC8]/50 py-3">
            <div>
              <span className="font-mono font-bold text-[#183B2B]">{c.code}</span>
              <span className="ms-3 text-xs text-[#79563C]">{c.type} — {Number(c.value)} (Used: {c.usedCount})</span>
            </div>
            <Button
              size="sm"
              variant="danger"
              onClick={async () => {
                await apiRequest(`/admin/coupons/${c.id}`, { method: 'DELETE' });
                refetch();
              }}
            >
              Delete
            </Button>
          </div>
        ))}
      </Card>
    </div>
  );
};

// 9. Homepage Banners & 10. Content CMS
export const AdminHomepagePage: React.FC = () => {
  const { notify } = useToast();
  const { data: banners, refetch } = useQuery({
    queryKey: ['admin-banners'],
    queryFn: async () => (await apiRequest<any[]>('/admin/cms/banners')).data,
  });

  const handleSave = async (b: any) => {
    await apiRequest(`/admin/cms/banners/${b.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        titleEn: b.titleEn,
        titleAr: b.titleAr,
        subtitleEn: b.subtitleEn,
        subtitleAr: b.subtitleAr,
      }),
    });
    refetch();
    notify('Banner updated');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">Homepage Management</h1>
      {(banners ?? []).map((b) => (
        <BannerEditor key={b.id} banner={b} onSave={handleSave} />
      ))}
    </div>
  );
};

const BannerEditor: React.FC<{ banner: any; onSave: (b: any) => void }> = ({ banner, onSave }) => {
  const [state, setState] = useState(banner);
  return (
    <Card className="p-5 space-y-3">
      <Badge variant="gold">{state.placement}</Badge>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Title (EN)" value={state.titleEn} onChange={(e) => setState({ ...state, titleEn: e.target.value })} />
        <Input label="Title (AR)" value={state.titleAr} onChange={(e) => setState({ ...state, titleAr: e.target.value })} />
      </div>
      <Button size="sm" onClick={() => onSave(state)}>Save Banner</Button>
    </Card>
  );
};

export const AdminContentPage: React.FC = () => {
  const { notify } = useToast();
  const { data: pages, refetch } = useQuery({
    queryKey: ['admin-pages'],
    queryFn: async () => (await apiRequest<any[]>('/admin/cms/pages')).data,
  });

  const handleSave = async (p: any) => {
    await apiRequest(`/admin/cms/pages/${p.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        titleEn: p.titleEn,
        titleAr: p.titleAr,
        contentEn: p.contentEn,
        contentAr: p.contentAr,
      }),
    });
    refetch();
    notify('Page saved');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">Content Management</h1>
      {(pages ?? []).map((p) => (
        <PageEditor key={p.id} page={p} onSave={handleSave} />
      ))}
    </div>
  );
};

const PageEditor: React.FC<{ page: any; onSave: (p: any) => void }> = ({ page, onSave }) => {
  const [state, setState] = useState(page);
  return (
    <Card className="p-5 space-y-3">
      <div className="font-mono text-xs text-[#79563C]">/{state.slug}</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Title (EN)" value={state.titleEn} onChange={(e) => setState({ ...state, titleEn: e.target.value })} />
        <Input label="Title (AR)" value={state.titleAr} onChange={(e) => setState({ ...state, titleAr: e.target.value })} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Textarea label="Content (EN)" rows={3} value={state.contentEn} onChange={(e) => setState({ ...state, contentEn: e.target.value })} />
        <Textarea label="Content (AR)" rows={3} value={state.contentAr} onChange={(e) => setState({ ...state, contentAr: e.target.value })} />
      </div>
      <Button size="sm" onClick={() => onSave(state)}>Save Page</Button>
    </Card>
  );
};

// 11. Shipping Settings
export const AdminShippingPage: React.FC = () => {
  const { notify } = useToast();
  const { data: rates, refetch } = useQuery({
    queryKey: ['admin-shipping'],
    queryFn: async () => (await apiRequest<any[]>('/admin/shipping')).data,
  });

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">Shipping Settings</h1>
      <Card className="p-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[#E9DDC8] text-xs text-[#79563C]">
              <th className="py-2 text-start">Governorate</th>
              <th className="py-2 text-start">Fee (EGP)</th>
              <th className="py-2 text-start">Free Threshold (EGP)</th>
              <th className="py-2 text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            {(rates ?? []).map((r) => (
              <tr key={r.id} className="border-b border-[#E9DDC8]/50">
                <td className="py-2">{r.governorate} ({r.governorateAr})</td>
                <td className="py-2 tabular-nums">{Number(r.feeEgp)} EGP</td>
                <td className="py-2 tabular-nums">{r.freeShippingThreshold ? `${Number(r.freeShippingThreshold)} EGP` : '—'}</td>
                <td className="py-2 text-end">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      const nextFee = Number(r.feeEgp) === 45 ? 50 : Number(r.feeEgp);
                      await apiRequest(`/admin/shipping/${r.id}`, {
                        method: 'PATCH',
                        body: JSON.stringify({ feeEgp: nextFee }),
                      });
                      refetch();
                      notify('Shipping rate updated');
                    }}
                  >
                    Sync Rate
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

// 12. Payment Settings & 13. Website Settings
export const AdminPaymentsPage: React.FC = () => {
  const { data } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => (await apiRequest<any>('/admin/settings')).data,
  });
  const gw = data?.paymentGateway;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">Payment Settings</h1>
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#183B2B]">Cash on Delivery (COD)</h2>
            <p className="text-xs text-[#79563C]">Active for all Egyptian governorates.</p>
          </div>
          <Badge variant="success">ACTIVE</Badge>
        </div>
        <hr className="border-[#E9DDC8]" />
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#183B2B]">Paymob Egypt (Cards & Wallets)</h2>
            <p className="text-xs text-[#79563C]">
              {gw?.configured ? 'Gateway credentials configured' : `Pending configuration: ${gw?.missingKeys?.join(', ')}`}
            </p>
          </div>
          <Badge variant={gw?.configured ? 'success' : 'warning'}>
            {gw?.configured ? 'CONFIGURED' : 'PENDING CREDENTIALS'}
          </Badge>
        </div>
      </Card>
    </div>
  );
};

export const AdminSettingsPage: React.FC = () => {
  const { notify } = useToast();
  const { data, refetch } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => (await apiRequest<any>('/admin/settings')).data,
  });

  const [edits, setEdits] = useState<Record<string, string>>({});

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const updates = Object.entries(edits).map(([key, value]) => ({ key, value }));
    if (updates.length === 0) return;
    await apiRequest('/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ updates }),
    });
    refetch();
    notify('Website settings saved');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">Website Settings</h1>
      <Card className="p-6">
        <form onSubmit={handleSave} className="space-y-4">
          {(data?.settings ?? []).map((s: any) => (
            <Input
              key={s.key}
              label={s.key}
              defaultValue={s.value}
              onChange={(e) => setEdits({ ...edits, [s.key]: e.target.value })}
            />
          ))}
          <Button type="submit">Save Settings</Button>
        </form>
      </Card>
    </div>
  );
};

// 14. Users & Roles Management
export const AdminUsersPage: React.FC = () => {
  const { notify } = useToast();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', roleName: 'ORDER_MANAGER' });
  const { data, refetch, error } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => (await apiRequest<any>('/admin/users')).data,
  });

  if (error) {
    return <Alert variant="warning">Only Super Admin / Admin can manage staff users and roles.</Alert>;
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/users', { method: 'POST', body: JSON.stringify(form) });
      setForm({ fullName: '', email: '', password: '', roleName: 'ORDER_MANAGER' });
      refetch();
      notify('Staff user created');
    } catch (err: any) {
      notify(err.message || 'Failed to create user', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">Users & Role Management</h1>
      <Card className="p-5">
        <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-5 items-end">
          <Input label="Full Name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <Input label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Password" type="password" required minLength={8} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <Select label="Role" value={form.roleName} onChange={(e) => setForm({ ...form, roleName: e.target.value })}>
            {['SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER'].map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </Select>
          <Button type="submit">Add Staff</Button>
        </form>
      </Card>

      <Card className="p-4">
        {(data?.users ?? []).map((u: any) => (
          <div key={u.id} className="flex items-center justify-between border-b border-[#E9DDC8]/50 py-3 text-sm">
            <div>
              <div className="font-semibold text-[#183B2B]">{u.fullName}</div>
              <div className="text-xs text-[#79563C]">{u.email}</div>
            </div>
            <Badge variant="forest">{u.role?.name}</Badge>
          </div>
        ))}
      </Card>
    </div>
  );
};
