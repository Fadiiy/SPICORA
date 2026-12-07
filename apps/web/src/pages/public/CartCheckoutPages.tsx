import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CheckCircle2, Heart, Minus, Package, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { useAuth, useCart, useLanguage, useToast } from '../../contexts/AppContexts';
import { apiRequest } from '../../lib/api';
import { SEOHead } from '../../components/seo/SEOHead';
import { Alert, Badge, Button, Card, EmptyState, Input, Select, Textarea } from '../../components/ui/Primitives';

// ==========================================
// 1. CART PAGE
// ==========================================
export const CartPage: React.FC = () => {
  const { locale, t, formatPrice } = useLanguage();
  const { cart, updateQuantity, switchVariant, removeItem, applyCoupon } = useCart();
  const { notify } = useToast();
  const [couponInput, setCouponInput] = useState('');
  const [applying, setApplying] = useState(false);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplying(true);
    try {
      await applyCoupon(couponInput.trim());
      notify(locale === 'ar' ? 'تم تطبيق كود الخصم' : 'Coupon applied');
    } catch (err: any) {
      notify(err.message || 'Invalid coupon', 'error');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <SEOHead title={t.cart.title} canonicalPath="/cart" />
      <h1 className="font-display text-3xl font-bold text-[#183B2B]">{t.cart.title}</h1>

      {cart.items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<ShoppingBag className="h-8 w-8" />}
            title={t.cart.emptyTitle}
            description={t.cart.emptyDesc}
            action={
              <Link to="/shop">
                <Button>{t.cart.browseShop}</Button>
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {cart.items.map((item) => (
              <Card key={item.variantId} className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="flex items-center gap-4">
                  <img
                    src={item.imageUrl || '/images/cat-whole-spices.jpg'}
                    alt={locale === 'ar' ? item.nameAr : item.nameEn}
                    className="h-20 w-20 rounded-xl object-cover border border-[#E9DDC8]"
                  />
                  <div>
                    <Link
                      to={`/products/${item.slug}`}
                      className="font-display text-lg font-semibold text-[#183B2B] hover:text-[#C99A36]"
                    >
                      {locale === 'ar' ? item.nameAr : item.nameEn}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#79563C]">
                      {item.availableVariants && item.availableVariants.length > 1 ? (
                        <select
                          value={item.variantId}
                          onChange={(e) => switchVariant(item.variantId, e.target.value)}
                          className="rounded border border-[#E9DDC8] bg-[#F8F5EE] px-2 py-0.5 text-xs font-medium text-[#183B2B]"
                        >
                          {item.availableVariants.map((av) => (
                            <option key={av.id} value={av.id}>
                              {locale === 'ar' ? av.weightLabelAr : av.weightLabelEn} ({formatPrice(av.priceEgp)})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span>{locale === 'ar' ? item.weightLabelAr : item.weightLabelEn}</span>
                      )}
                      <span>• {item.sku}</span>
                    </div>
                    <div className="mt-1 text-sm font-semibold text-[#183B2B] tabular-nums">
                      {formatPrice(item.effectiveUnitPriceEgp)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="inline-flex items-center rounded-lg border border-[#E9DDC8] bg-[#F8F5EE]">
                    <button
                      onClick={() => updateQuantity(item.variantId, Math.max(1, item.quantity - 1))}
                      className="p-2 hover:bg-[#E9DDC8]/50 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center text-sm font-bold tabular-nums">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                      className="p-2 hover:bg-[#E9DDC8]/50 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="w-24 text-end font-bold text-[#183B2B] tabular-nums">
                    {formatPrice(item.lineTotalEgp)}
                  </div>

                  <button
                    onClick={() => removeItem(item.variantId)}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50 cursor-pointer"
                    aria-label="Remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>

          <Card className="p-6 self-start space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#183B2B]">{t.checkout.orderSummary}</h2>

            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <Input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder={t.cart.couponPlaceholder}
              />
              <Button type="submit" variant="secondary" loading={applying}>
                {t.cart.applyCoupon}
              </Button>
            </form>

            {cart.couponCode && (
              <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                <span>Coupon: {cart.couponCode}</span>
                <button onClick={() => applyCoupon(null)} className="underline cursor-pointer">
                  {t.cart.removeCoupon}
                </button>
              </div>
            )}

            <div className="space-y-2 border-t border-[#E9DDC8] pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[#79563C]">{t.cart.subtotal}</span>
                <span className="font-semibold tabular-nums">{formatPrice(cart.subtotalEgp)}</span>
              </div>
              {cart.discountEgp > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>{t.cart.discount}</span>
                  <span className="font-semibold tabular-nums">-{formatPrice(cart.discountEgp)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#79563C]">{t.cart.shipping}</span>
                <span className="text-xs text-[#79563C]">{t.cart.calculatedAtCheckout}</span>
              </div>
              <div className="flex justify-between border-t border-[#E9DDC8] pt-3 text-base font-bold text-[#183B2B]">
                <span>{t.cart.total}</span>
                <span className="tabular-nums">{formatPrice(cart.totalEgp)}</span>
              </div>
            </div>

            <Link to="/checkout" className="block">
              <Button variant="gold" size="lg" className="w-full">
                {t.cart.proceedCheckout}
              </Button>
            </Link>
          </Card>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 2. CHECKOUT PAGE
// ==========================================
const checkoutSchema = z.object({
  customerName: z.string().min(2),
  customerPhone: z.string().min(7),
  customerEmail: z.string().email(),
  shippingGovernorate: z.string().min(2),
  shippingCity: z.string().min(2),
  shippingAddress: z.string().min(5),
  notes: z.string().optional(),
  paymentMethod: z.enum(['COD', 'ONLINE_PAYMOB']),
});

type CheckoutForm = z.infer<typeof checkoutSchema>;

export const CheckoutPage: React.FC = () => {
  const { locale, t, formatPrice } = useLanguage();
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const { notify } = useToast();

  const [orderResult, setOrderResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [idempotencyKey] = useState(() => `chk_${crypto.randomUUID()}`);

  const { data: shippingZones } = useQuery({
    queryKey: ['shipping-zones'],
    queryFn: async () => (await apiRequest<any[]>('/shipping/zones')).data,
  });

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      customerName: user?.fullName ?? '',
      customerEmail: user?.email ?? '',
      customerPhone: user?.phone ?? '',
      shippingGovernorate: 'Cairo',
      paymentMethod: 'COD',
    },
  });

  const selectedGov = watch('shippingGovernorate');
  const selectedPayment = watch('paymentMethod');

  const { data: shippingCalc } = useQuery({
    queryKey: ['shipping-calc', selectedGov, cart.subtotalEgp, cart.discountEgp],
    enabled: Boolean(selectedGov),
    queryFn: async () =>
      (
        await apiRequest<{ feeEgp: number; estimatedDaysMin: number; estimatedDaysMax: number }>(
          '/shipping/calculate',
          {
            method: 'POST',
            body: JSON.stringify({
              governorate: selectedGov,
              subtotalEgp: Math.max(0, cart.subtotalEgp - cart.discountEgp),
            }),
          }
        )
      ).data,
  });

  const shippingFee = shippingCalc?.feeEgp ?? 0;
  const finalTotal = Math.max(0, cart.subtotalEgp - cart.discountEgp) + shippingFee;

  const onSubmit = async (values: CheckoutForm) => {
    setSubmitting(true);
    try {
      const { data } = await apiRequest<any>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          ...values,
          locale,
          idempotencyKey,
          couponCode: cart.couponCode,
          items: cart.items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        }),
      });
      setOrderResult(data);
      await refreshCart();
      notify(t.checkout.orderSuccessTitle);
    } catch (err: any) {
      notify(err.message || 'Order failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (orderResult) {
    const order = orderResult.order;
    const paySession = orderResult.paymentSession;
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <SEOHead title={t.checkout.orderSuccessTitle} />
        <Card className="p-8 text-center">
          <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-600" />
          <h1 className="mt-4 font-display text-3xl font-bold text-[#183B2B]">{t.checkout.orderSuccessTitle}</h1>
          <p className="mt-2 text-sm text-[#79563C]">
            {t.checkout.orderNumber}:{' '}
            <span className="font-mono font-bold text-[#183B2B]">{order.orderNumber}</span>
          </p>
          <div className="mt-4 text-lg font-bold text-[#183B2B] tabular-nums">
            {t.cart.total}: {formatPrice(Number(order.totalEgp))}
          </div>

          {paySession?.mode === 'PENDING_CONFIGURATION' && (
            <Alert variant="warning" className="mt-6 text-start" title="Paymob Gateway Pending Configuration">
              {paySession.message}
            </Alert>
          )}

          {paySession?.iframeUrl && (
            <div className="mt-6">
              <a href={paySession.iframeUrl} target="_blank" rel="noreferrer">
                <Button variant="gold" size="lg">Complete Online Payment</Button>
              </a>
            </div>
          )}

          <div className="mt-8 flex justify-center gap-3">
            <Link to={`/track-order?order=${order.orderNumber}`}>
              <Button>{t.checkout.trackThisOrder}</Button>
            </Link>
            <Link to="/shop">
              <Button variant="outline">{t.cart.browseShop}</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <SEOHead title={t.checkout.title} canonicalPath="/checkout" />
      <h1 className="font-display text-3xl font-bold text-[#183B2B]">{t.checkout.title}</h1>

      {cart.items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title={t.cart.emptyTitle}
            action={<Link to="/shop"><Button>{t.cart.browseShop}</Button></Link>}
          />
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-8 grid gap-8 lg:grid-cols-3">
          <Card className="space-y-5 p-6 lg:col-span-2">
            <h2 className="font-display text-xl font-semibold text-[#183B2B]">{t.checkout.customerInfo}</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label={t.checkout.fullName} {...register('customerName')} error={errors.customerName?.message} />
              <Input label={t.checkout.phone} {...register('customerPhone')} error={errors.customerPhone?.message} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Input label={t.checkout.email} type="email" {...register('customerEmail')} error={errors.customerEmail?.message} />
              <Select label={t.checkout.governorate} {...register('shippingGovernorate')}>
                {(shippingZones ?? [{ governorate: 'Cairo', governorateAr: 'القاهرة' }]).map((z) => (
                  <option key={z.governorate} value={z.governorate}>
                    {locale === 'ar' ? z.governorateAr : z.governorate}
                  </option>
                ))}
              </Select>
            </div>

            <Input label={t.checkout.city} {...register('shippingCity')} error={errors.shippingCity?.message} />
            <Input label={t.checkout.address} {...register('shippingAddress')} error={errors.shippingAddress?.message} />
            <Textarea label={t.checkout.notes} rows={2} {...register('notes')} />

            <div className="pt-4 border-t border-[#E9DDC8]">
              <h2 className="font-display text-xl font-semibold text-[#183B2B]">{t.checkout.paymentMethod}</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${
                    selectedPayment === 'COD' ? 'border-[#183B2B] bg-[#F8F5EE]' : 'border-[#E9DDC8]'
                  }`}
                >
                  <input type="radio" value="COD" {...register('paymentMethod')} className="mt-1 accent-[#183B2B]" />
                  <div>
                    <div className="font-semibold text-sm text-[#183B2B]">{t.checkout.cod}</div>
                    <div className="text-xs text-[#79563C]">{t.checkout.codDesc}</div>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${
                    selectedPayment === 'ONLINE_PAYMOB' ? 'border-[#183B2B] bg-[#F8F5EE]' : 'border-[#E9DDC8]'
                  }`}
                >
                  <input
                    type="radio"
                    value="ONLINE_PAYMOB"
                    {...register('paymentMethod')}
                    className="mt-1 accent-[#183B2B]"
                  />
                  <div>
                    <div className="font-semibold text-sm text-[#183B2B]">{t.checkout.online}</div>
                    <div className="text-xs text-[#79563C]">{t.checkout.onlineDesc}</div>
                  </div>
                </label>
              </div>
            </div>
          </Card>

          <Card className="p-6 self-start space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#183B2B]">{t.checkout.orderSummary}</h2>
            <div className="space-y-2.5 max-h-60 overflow-y-auto text-sm">
              {cart.items.map((item) => (
                <div key={item.variantId} className="flex justify-between gap-2">
                  <span className="text-[#183B2B]">
                    {locale === 'ar' ? item.nameAr : item.nameEn} ({locale === 'ar' ? item.weightLabelAr : item.weightLabelEn}) × {item.quantity}
                  </span>
                  <span className="font-semibold tabular-nums">{formatPrice(item.lineTotalEgp)}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2 border-t border-[#E9DDC8] pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[#79563C]">{t.cart.subtotal}</span>
                <span className="tabular-nums">{formatPrice(cart.subtotalEgp)}</span>
              </div>
              {cart.discountEgp > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>{t.cart.discount}</span>
                  <span className="tabular-nums">-{formatPrice(cart.discountEgp)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#79563C]">{t.cart.shipping}</span>
                <span className="tabular-nums">{shippingFee === 0 ? 'Free' : formatPrice(shippingFee)}</span>
              </div>
              <div className="flex justify-between border-t border-[#E9DDC8] pt-3 text-base font-bold text-[#183B2B]">
                <span>{t.cart.total}</span>
                <span className="tabular-nums">{formatPrice(finalTotal)}</span>
              </div>
            </div>

            <Button type="submit" variant="gold" size="lg" loading={submitting} className="w-full">
              {t.checkout.placeOrder}
            </Button>
          </Card>
        </form>
      )}
    </div>
  );
};

// ==========================================
// 3. WISHLIST PAGE
// ==========================================
export const WishlistPage: React.FC = () => {
  const { locale, t, formatPrice } = useLanguage();
  const { addToCart, toggleWishlist } = useCart();
  const { notify } = useToast();

  const { data: items, refetch } = useQuery({
    queryKey: ['wishlist-items'],
    queryFn: async () => (await apiRequest<any[]>('/wishlist')).data,
  });

  const handleMoveToCart = async (item: any) => {
    const firstVar = item.variants?.[0];
    if (!firstVar) return;
    await addToCart(firstVar.id, 1);
    await toggleWishlist(item.productId);
    await refetch();
    notify(locale === 'ar' ? 'تم النقل إلى السلة' : 'Moved to cart');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <SEOHead title={t.nav.wishlist} canonicalPath="/wishlist" />
      <h1 className="font-display text-3xl font-bold text-[#183B2B]">{t.nav.wishlist}</h1>

      {!items || items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={<Heart className="h-8 w-8" />}
            title={locale === 'ar' ? 'قائمة المفضلة فارغة' : 'Your wishlist is empty'}
            action={<Link to="/shop"><Button>{t.cart.browseShop}</Button></Link>}
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden p-4 flex flex-col">
              <img
                src={item.imageUrl || '/images/cat-whole-spices.jpg'}
                alt={locale === 'ar' ? item.nameAr : item.nameEn}
                className="aspect-[4/3] w-full rounded-xl object-cover"
              />
              <Link to={`/products/${item.slug}`} className="mt-3 font-display text-lg font-semibold text-[#183B2B]">
                {locale === 'ar' ? item.nameAr : item.nameEn}
              </Link>
              <div className="mt-1 text-sm font-bold text-[#C99A36] tabular-nums">
                {item.variants[0] ? formatPrice(item.variants[0].priceEgp) : ''}
              </div>
              <div className="mt-4 flex gap-2">
                <Button size="sm" className="flex-1" onClick={() => handleMoveToCart(item)}>
                  {t.product.addToCart}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    await toggleWishlist(item.productId);
                    refetch();
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

// ==========================================
// 4. ORDER TRACKING PAGE
// ==========================================
export const OrderTrackingPage: React.FC = () => {
  const { locale, t, formatPrice } = useLanguage();
  const params = new URLSearchParams(window.location.search);
  const [orderNumber, setOrderNumber] = useState(params.get('order') ?? '');
  const [contact, setContact] = useState('');
  const [tracked, setTracked] = useState<any>(null);
  const [error, setError] = useState('');

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const q = contact ? `?contact=${encodeURIComponent(contact)}` : '';
      const { data } = await apiRequest<any>(`/orders/track/${encodeURIComponent(orderNumber.trim())}${q}`);
      setTracked(data);
    } catch (err: any) {
      setTracked(null);
      setError(err.message || 'Order not found');
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <SEOHead title={t.nav.trackOrder} canonicalPath="/track-order" />
      <h1 className="font-display text-3xl font-bold text-[#183B2B]">{t.nav.trackOrder}</h1>

      <Card className="mt-6 p-6">
        <form onSubmit={handleTrack} className="space-y-4">
          <Input
            label={t.checkout.orderNumber}
            placeholder="SPC-261207-XXXXXX"
            required
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
          />
          <Input
            label={locale === 'ar' ? 'البريد الإلكتروني أو الهاتف (اختياري للتحقق)' : 'Email or Phone (optional verification)'}
            value={contact}
            onChange={(e) => setContact(e.target.value)}
          />
          <Button type="submit" className="w-full">{t.checkout.trackThisOrder}</Button>
        </form>

        {error && <Alert variant="error" className="mt-4">{error}</Alert>}

        {tracked && (
          <div className="mt-6 space-y-4 border-t border-[#E9DDC8] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-[#C99A36]" />
                <span className="font-mono font-bold text-[#183B2B]">{tracked.orderNumber}</span>
              </div>
              <Badge variant="gold">{tracked.status}</Badge>
            </div>
            <div className="text-sm text-[#79563C]">
              {tracked.shippingGovernorate} — {tracked.shippingCity}
            </div>
            {tracked.trackingNote && (
              <Alert variant="info">{tracked.trackingNote}</Alert>
            )}
            <div className="space-y-2 text-sm">
              {tracked.items?.map((i: any) => (
                <div key={i.id} className="flex justify-between">
                  <span>{locale === 'ar' ? i.productNameAr : i.productNameEn} × {i.quantity}</span>
                  <span className="font-semibold tabular-nums">{formatPrice(Number(i.totalPriceEgp))}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between border-t border-[#E9DDC8] pt-3 font-bold text-[#183B2B]">
              <span>{t.cart.total}</span>
              <span className="tabular-nums">{formatPrice(tracked.totalEgp)}</span>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};
