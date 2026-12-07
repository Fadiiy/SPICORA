import React, { useState } from 'react';
import { Link, Navigate, Outlet, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { LogOut, MapPin, Package, Plus, Trash2, User, Heart } from 'lucide-react';
import { useAuth, useLanguage, useToast } from '../../contexts/AppContexts';
import { apiRequest } from '../../lib/api';
import { SEOHead } from '../../components/seo/SEOHead';
import { Alert, Badge, Button, Card, Input } from '../../components/ui/Primitives';

export const LoginPage: React.FC = () => {
  const { t, locale } = useLanguage();
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      notify(locale === 'ar' ? 'مرحباً بعودتك' : 'Welcome back');
      navigate('/account');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <SEOHead title={t.auth.login} canonicalPath="/account/login" />
      <Card className="p-8 space-y-5">
        <h1 className="font-display text-3xl font-bold text-[#183B2B]">{t.auth.login}</h1>
        {error && <Alert variant="error">{error}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label={t.auth.email} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label={t.auth.password} type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="text-end">
            <Link to="/account/forgot-password" className="text-xs text-[#79563C] hover:underline">
              {t.auth.forgotPassword}
            </Link>
          </div>
          <Button type="submit" loading={loading} className="w-full">{t.auth.login}</Button>
        </form>
        <p className="text-center text-xs text-[#79563C]">
          {t.auth.noAccount}{' '}
          <Link to="/account/register" className="font-semibold text-[#183B2B] hover:underline">
            {t.auth.register}
          </Link>
        </p>
        <div className="rounded-lg bg-[#F8F5EE] p-3 text-[11px] text-[#79563C]">
          Demo customer: <code>customer@spicora.example</code> / <code>Customer@123456</code>
        </div>
      </Card>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { t } = useLanguage();
  const { register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register({ fullName, email, phone, password });
      notify('Account created');
      navigate('/account');
    } catch (err: any) {
      setError(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <SEOHead title={t.auth.register} canonicalPath="/account/register" />
      <Card className="p-8 space-y-5">
        <h1 className="font-display text-3xl font-bold text-[#183B2B]">{t.auth.register}</h1>
        {error && <Alert variant="error">{error}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label={t.auth.fullName} required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          <Input label={t.auth.email} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label={t.auth.phone} value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Input label={t.auth.password} type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" loading={loading} className="w-full">{t.auth.register}</Button>
        </form>
        <p className="text-center text-xs text-[#79563C]">
          {t.auth.hasAccount}{' '}
          <Link to="/account/login" className="font-semibold text-[#183B2B] hover:underline">
            {t.auth.login}
          </Link>
        </p>
      </Card>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { data } = await apiRequest<{ message: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    setMsg(data.message);
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <SEOHead title={t.auth.forgotPassword} />
      <Card className="p-8 space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#183B2B]">{t.auth.forgotPassword}</h1>
        {msg && <Alert variant="success">{msg}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label={t.auth.email} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" className="w-full">{t.auth.resetPassword}</Button>
        </form>
      </Card>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: params.get('token') ?? '', newPassword: password }),
      });
      navigate('/account/login');
    } catch (err: any) {
      setError(err.message || 'Reset failed');
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <SEOHead title={t.auth.resetPassword} />
      <Card className="p-8 space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#183B2B]">{t.auth.resetPassword}</h1>
        {error && <Alert variant="error">{error}</Alert>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label={t.auth.password} type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          <Button type="submit" className="w-full">{t.auth.resetPassword}</Button>
        </form>
      </Card>
    </div>
  );
};

export const AccountLayout: React.FC = () => {
  const { user, loading, logout } = useAuth();
  const { locale, t } = useLanguage();
  const navigate = useNavigate();

  if (loading) return <div className="p-12 text-center">{t.common.loading}</div>;
  if (!user) return <Navigate to="/account/login" replace />;

  const links = [
    { to: '/account', label: locale === 'ar' ? 'ملخص الحساب' : 'My Account', icon: User },
    { to: '/account/profile', label: locale === 'ar' ? 'الملف الشخصي' : 'My Profile', icon: User },
    { to: '/account/addresses', label: locale === 'ar' ? 'عناويني' : 'My Addresses', icon: MapPin },
    { to: '/account/orders', label: locale === 'ar' ? 'طلباتي' : 'My Orders', icon: Package },
    { to: '/account/wishlist', label: t.nav.wishlist, icon: Heart },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-4">
        <Card className="p-4 self-start space-y-1">
          <div className="mb-3 border-b border-[#E9DDC8] pb-3 px-2">
            <div className="font-display font-bold text-[#183B2B]">{user.fullName}</div>
            <div className="text-xs text-[#79563C]">{user.email}</div>
          </div>
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-[#183B2B] hover:bg-[#F8F5EE]"
            >
              <l.icon className="h-4 w-4 text-[#C99A36]" />
              <span>{l.label}</span>
            </Link>
          ))}
          <button
            onClick={async () => {
              await logout();
              navigate('/');
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>{t.auth.logout}</span>
          </button>
        </Card>
        <div className="lg:col-span-3">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export const MyAccountOverview: React.FC = () => {
  const { user } = useAuth();
  const { locale, formatPrice } = useLanguage();
  const { data: orders } = useQuery({
    queryKey: ['my-orders'],
    queryFn: async () => (await apiRequest<any[]>('/orders')).data,
  });

  return (
    <Card className="p-6 space-y-4">
      <SEOHead title="My Account" />
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">
        {locale === 'ar' ? `مرحباً، ${user?.fullName}` : `Welcome, ${user?.fullName}`}
      </h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[#E9DDC8] bg-[#F8F5EE] p-4">
          <div className="text-xs text-[#79563C]">{locale === 'ar' ? 'إجمالي الطلبات' : 'Total Orders'}</div>
          <div className="mt-1 text-2xl font-bold text-[#183B2B] tabular-nums">{orders?.length ?? 0}</div>
        </div>
        <div className="rounded-xl border border-[#E9DDC8] bg-[#F8F5EE] p-4">
          <div className="text-xs text-[#79563C]">{locale === 'ar' ? 'آخر طلب' : 'Latest Order'}</div>
          <div className="mt-1 text-base font-bold text-[#183B2B]">
            {orders?.[0] ? `${orders[0].orderNumber} (${formatPrice(Number(orders[0].totalEgp))})` : '—'}
          </div>
        </div>
      </div>
    </Card>
  );
};

export const MyProfilePage: React.FC = () => {
  const { user, refreshMe } = useAuth();
  const { t } = useLanguage();
  const { notify } = useToast();
  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/users/profile', {
      method: 'PATCH',
      body: JSON.stringify({ fullName, phone }),
    });
    await refreshMe();
    notify('Profile updated');
  };

  return (
    <Card className="p-6">
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">My Profile</h1>
      <form onSubmit={handleSave} className="mt-5 max-w-md space-y-4">
        <Input label={t.auth.fullName} value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <Input label={t.auth.phone} value={phone} onChange={(e) => setPhone(e.target.value)} />
        <Button type="submit">{t.common.save}</Button>
      </form>
    </Card>
  );
};

export const MyAddressesPage: React.FC = () => {
  const { t } = useLanguage();
  const { notify } = useToast();
  const [form, setForm] = useState({ label: 'Home', fullName: '', phone: '', governorate: 'Cairo', city: '', street: '' });

  const { data: addresses, refetch } = useQuery({
    queryKey: ['my-addresses'],
    queryFn: async () => (await apiRequest<any[]>('/users/addresses')).data,
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/users/addresses', { method: 'POST', body: JSON.stringify(form) });
    setForm({ label: 'Home', fullName: '', phone: '', governorate: 'Cairo', city: '', street: '' });
    refetch();
    notify('Address saved');
  };

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <h1 className="font-display text-2xl font-bold text-[#183B2B]">My Addresses</h1>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {(addresses ?? []).map((a) => (
            <div key={a.id} className="rounded-xl border border-[#E9DDC8] p-4 text-sm">
              <div className="flex items-center justify-between">
                <Badge variant="beige">{a.label}</Badge>
                <button
                  onClick={async () => {
                    await apiRequest(`/users/addresses/${a.id}`, { method: 'DELETE' });
                    refetch();
                  }}
                  className="text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 font-semibold text-[#183B2B]">{a.fullName}</div>
              <div className="text-xs text-[#79563C]">{a.governorate}, {a.city} — {a.street}</div>
              <div className="text-xs text-[#79563C]">{a.phone}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <h2 className="font-display text-lg font-semibold text-[#183B2B] flex items-center gap-2">
          <Plus className="h-4 w-4" /> Add New Address
        </h2>
        <form onSubmit={handleAdd} className="mt-4 grid gap-3 sm:grid-cols-2">
          <Input label="Label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
          <Input label={t.auth.fullName} required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
          <Input label={t.auth.phone} required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label={t.checkout.governorate} required value={form.governorate} onChange={(e) => setForm({ ...form, governorate: e.target.value })} />
          <Input label={t.checkout.city} required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          <Input label={t.checkout.address} required value={form.street} onChange={(e) => setForm({ ...form, street: e.target.value })} />
          <div className="sm:col-span-2">
            <Button type="submit">{t.common.save}</Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export const MyOrdersPage: React.FC = () => {
  const { formatPrice } = useLanguage();
  const { data: orders } = useQuery({
    queryKey: ['my-orders'],
    queryFn: async () => (await apiRequest<any[]>('/orders')).data,
  });

  return (
    <Card className="p-6">
      <h1 className="font-display text-2xl font-bold text-[#183B2B]">My Orders</h1>
      <div className="mt-4 space-y-3">
        {(orders ?? []).map((o) => (
          <Link
            key={o.id}
            to={`/account/orders/${o.orderNumber}`}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E9DDC8] p-4 hover:bg-[#F8F5EE]"
          >
            <div>
              <div className="font-mono font-bold text-[#183B2B]">{o.orderNumber}</div>
              <div className="text-xs text-[#79563C]">{new Date(o.createdAt).toLocaleDateString()}</div>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="gold">{o.status}</Badge>
              <span className="font-bold text-[#183B2B] tabular-nums">{formatPrice(Number(o.totalEgp))}</span>
            </div>
          </Link>
        ))}
      </div>
    </Card>
  );
};

export const MyOrderDetailsPage: React.FC = () => {
  const { orderNumber } = useParams();
  const { locale, formatPrice } = useLanguage();
  const { data: order } = useQuery({
    queryKey: ['my-order', orderNumber],
    queryFn: async () => (await apiRequest<any>(`/orders/${orderNumber}`)).data,
  });

  if (!order) return <Card className="p-6">Loading...</Card>;

  return (
    <Card className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-mono text-xl font-bold text-[#183B2B]">{order.orderNumber}</h1>
        <Badge variant="gold">{order.status}</Badge>
      </div>
      <div className="text-sm text-[#79563C]">
        {order.shippingGovernorate}, {order.shippingCity} — {order.shippingAddress}
      </div>
      <div className="space-y-2 border-t border-[#E9DDC8] pt-4 text-sm">
        {order.items?.map((i: any) => (
          <div key={i.id} className="flex justify-between">
            <span>{locale === 'ar' ? i.productNameAr : i.productNameEn} ({i.weightLabelEn}) × {i.quantity}</span>
            <span className="font-semibold tabular-nums">{formatPrice(Number(i.totalPriceEgp))}</span>
          </div>
        ))}
      </div>
      <div className="flex justify-between border-t border-[#E9DDC8] pt-3 font-bold text-[#183B2B]">
        <span>Total</span>
        <span className="tabular-nums">{formatPrice(Number(order.totalEgp))}</span>
      </div>
    </Card>
  );
};
