import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Heart, Minus, Plus, QrCode, ShieldCheck, ShoppingBag, Star, Truck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useCart, useLanguage, useToast } from '../../contexts/AppContexts';
import { apiRequest } from '../../lib/api';
import { ProductCard } from '../../components/product/ProductCard';
import { SEOHead } from '../../components/seo/SEOHead';
import { Alert, Badge, Button, ErrorState, Input, Modal, Skeleton, Textarea } from '../../components/ui/Primitives';

export const ProductDetailsPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { locale, t, formatPrice } = useLanguage();
  const { addToCart, wishlistIds, toggleWishlist } = useCart();
  const { notify } = useToast();

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [qrOpen, setQrOpen] = useState(false);
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const { data: product, isLoading, error, refetch } = useQuery({
    queryKey: ['product-detail', slug],
    queryFn: async () => (await apiRequest<any>(`/products/${slug}`)).data,
  });

  const [recentSlugs, setRecentSlugs] = useState<string[]>([]);
  useEffect(() => {
    if (!slug) return;
    try {
      const prev: string[] = JSON.parse(localStorage.getItem('spicora_recent_slugs') || '[]');
      setRecentSlugs(prev.filter((s) => s !== slug).slice(0, 4));
      const next = [slug, ...prev.filter((s) => s !== slug)].slice(0, 8);
      localStorage.setItem('spicora_recent_slugs', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  }, [slug]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          <Skeleton className="aspect-square" />
          <div className="space-y-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-32" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <ErrorState title="Product Not Found" message={(error as Error)?.message} onRetry={() => refetch()} />
      </div>
    );
  }

  const variants = product.variants ?? [];
  const variant = variants[selectedIdx] ?? variants[0];
  const name = locale === 'ar' ? product.nameAr : product.nameEn;
  const desc = locale === 'ar' ? product.descriptionAr : product.descriptionEn;
  const ingredients = locale === 'ar' ? product.ingredientsAr : product.ingredientsEn;
  const storage = locale === 'ar' ? product.storageInstructionsAr : product.storageInstructionsEn;
  const basePrice = variant?.priceEgp ?? 0;
  const effectivePrice =
    product.discountPercent > 0
      ? Math.round(basePrice * (1 - product.discountPercent / 100) * 100) / 100
      : basePrice;
  const isWishlisted = wishlistIds.includes(product.id);

  const handleAdd = async (goCheckout = false) => {
    if (!variant) return;
    try {
      await addToCart(variant.id, quantity);
      notify(locale === 'ar' ? `تمت إضافة ${name} إلى السلة` : `${name} added to cart`);
      if (goCheckout) navigate('/checkout');
    } catch (err: any) {
      notify(err.message || 'Could not add item', 'error');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          productId: product.id,
          authorName: reviewName,
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      setReviewName('');
      setReviewComment('');
      notify(locale === 'ar' ? 'تم إرسال تقييمك للمراجعة' : 'Review submitted for moderation');
    } catch (err: any) {
      notify(err.message || 'Failed to submit review', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SEOHead
        title={name}
        description={locale === 'ar' ? product.metaDescriptionAr : product.metaDescriptionEn}
        canonicalPath={`/products/${product.slug}`}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name,
          sku: variant?.sku,
          description: desc,
          offers: {
            '@type': 'Offer',
            priceCurrency: 'EGP',
            price: effectivePrice,
            availability: variant?.isAvailable ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          },
        }}
      />

      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-xs text-[#79563C]">
        <Link to="/" className="hover:text-[#183B2B]">{t.nav.home}</Link>
        <span>/</span>
        <Link to="/shop" className="hover:text-[#183B2B]">{t.nav.shop}</Link>
        {product.category && (
          <>
            <span>/</span>
            <Link to={`/categories/${product.category.slug}`} className="hover:text-[#183B2B]">
              {locale === 'ar' ? product.category.nameAr : product.category.nameEn}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="font-semibold text-[#183B2B]">{name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Image Gallery */}
        <div className="space-y-4">
          <div className="overflow-hidden rounded-3xl border border-[#E9DDC8] bg-white">
            <img
              src={product.images[0]?.url || '/images/cat-whole-spices.jpg'}
              alt={name}
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          {product.isDemo && (
            <Alert variant="info" title={t.product.demoBadge}>
              {locale === 'ar'
                ? 'بيانات هذا المنتج وأسعاره مبدئية لأغراض العرض ويمكن تعديلها من لوحة التحكم.'
                : 'This product listing is marked DEMO for initial evaluation and can be edited in Admin.'}
              {variant?.referencePriceEgp && (
                <div className="mt-1 text-xs font-medium">
                  {t.product.refPrice}: {formatPrice(variant.referencePriceEgp)} ({product.researchSource})
                </div>
              )}
            </Alert>
          )}
        </div>

        {/* Product Info */}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {product.category && (
              <Badge variant="beige">
                {locale === 'ar' ? product.category.nameAr : product.category.nameEn}
              </Badge>
            )}
            {product.discountPercent > 0 && <Badge variant="gold">-{product.discountPercent}%</Badge>}
            <span className="text-xs font-mono text-[#79563C]">SKU: {variant?.sku}</span>
          </div>

          <h1 className="mt-3 font-display text-3xl font-bold text-[#183B2B] sm:text-4xl">{name}</h1>

          <div className="mt-3 flex items-center gap-4">
            <div className="flex items-center gap-1 text-sm font-semibold text-[#183B2B]">
              <Star className="h-4 w-4 fill-[#C99A36] text-[#C99A36]" />
              <span>{product.rating || '—'}</span>
              <span className="text-xs font-normal text-[#79563C]">({product.reviewCount})</span>
            </div>
            <Badge variant={variant?.isAvailable ? 'success' : 'danger'}>
              {variant?.isAvailable ? `${t.product.inStock} (${variant.stockQuantity})` : t.product.outOfStock}
            </Badge>
          </div>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-[#183B2B] tabular-nums">{formatPrice(effectivePrice)}</span>
            {product.discountPercent > 0 && (
              <span className="text-lg text-[#79563C] line-through tabular-nums">{formatPrice(basePrice)}</span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#10291F]/85">{desc}</p>

          {/* Weight Selector */}
          <div className="mt-6">
            <div className="mb-2 text-xs font-semibold text-[#183B2B]">{t.product.selectWeight}</div>
            <div className="flex flex-wrap gap-2">
              {variants.map((v: any, idx: number) => (
                <button
                  key={v.id}
                  onClick={() => setSelectedIdx(idx)}
                  className={`rounded-xl border px-4 py-2 text-sm font-semibold transition-all cursor-pointer ${
                    idx === selectedIdx
                      ? 'border-[#183B2B] bg-[#183B2B] text-[#F8F5EE]'
                      : 'border-[#E9DDC8] bg-white text-[#183B2B] hover:border-[#C99A36]'
                  }`}
                >
                  {locale === 'ar' ? v.weightLabelAr : v.weightLabelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity + Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-xl border border-[#E9DDC8] bg-white">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2.5 text-[#183B2B] hover:bg-[#F8F5EE] cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold tabular-nums">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(variant?.stockQuantity || 50, q + 1))}
                className="p-2.5 text-[#183B2B] hover:bg-[#F8F5EE] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button size="lg" disabled={!variant?.isAvailable} onClick={() => handleAdd(false)} className="flex-1">
              <ShoppingBag className="h-4 w-4" />
              {t.product.addToCart}
            </Button>

            <Button variant="gold" size="lg" disabled={!variant?.isAvailable} onClick={() => handleAdd(true)}>
              {t.product.buyNow}
            </Button>

            <Button variant="outline" size="lg" onClick={() => toggleWishlist(product.id)}>
              <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-[#C99A36] text-[#C99A36]' : ''}`} />
            </Button>
          </div>

          {/* Packaging & QR button */}
          <div className="mt-4">
            <Button variant="ghost" size="sm" onClick={() => setQrOpen(true)}>
              <QrCode className="h-4 w-4 text-[#C99A36]" />
              {t.product.packagingConcept}
            </Button>
          </div>

          {/* Details Box */}
          <div className="mt-6 space-y-3 rounded-2xl border border-[#E9DDC8] bg-white p-5 text-sm">
            <div>
              <span className="font-semibold text-[#183B2B]">{t.product.ingredients}: </span>
              <span className="text-[#79563C]">{ingredients}</span>
            </div>
            <div>
              <span className="font-semibold text-[#183B2B]">{t.product.storage}: </span>
              <span className="text-[#79563C]">{storage}</span>
            </div>
            <div>
              <span className="font-semibold text-[#183B2B]">{t.product.origin}: </span>
              <span className="text-[#79563C]">{product.originCountry || t.product.notSpecified}</span>
            </div>
            <div className="flex items-center gap-2 pt-2 text-xs text-[#183B2B]">
              <Truck className="h-4 w-4 text-[#C99A36]" />
              <span>{locale === 'ar' ? 'توصيل لجميع محافظات مصر خلال ١-٥ أيام عمل' : 'Delivery across Egypt in 1–5 business days'}</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#183B2B]">
              <ShieldCheck className="h-4 w-4 text-[#C99A36]" />
              <span>{locale === 'ar' ? 'تعبئة محكمة لحفظ النكهة والزيوت العطرية' : 'Sealed protective packaging for aroma retention'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="mt-16 grid gap-8 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#183B2B]">{t.product.reviews}</h2>
          <div className="mt-4 space-y-4">
            {(product.reviews ?? []).length === 0 ? (
              <p className="text-sm text-[#79563C]">
                {locale === 'ar' ? 'لا توجد تقييمات معتمدة بعد.' : 'No approved reviews yet.'}
              </p>
            ) : (
              product.reviews.map((r: any) => (
                <div key={r.id} className="rounded-xl border border-[#E9DDC8] bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#183B2B]">{r.authorName}</span>
                    <span className="text-xs font-bold text-[#C99A36]">{r.rating} / 5 ★</span>
                  </div>
                  {r.title && <div className="mt-1 text-sm font-medium text-[#10291F]">{r.title}</div>}
                  <p className="mt-1 text-sm text-[#79563C]">{r.comment}</p>
                </div>
              ))
            )}
          </div>
        </div>

        <form onSubmit={handleReviewSubmit} className="rounded-2xl border border-[#E9DDC8] bg-white p-6 space-y-4 self-start">
          <h3 className="font-display text-xl font-semibold text-[#183B2B]">{t.product.writeReview}</h3>
          <Input
            label={t.auth.fullName}
            required
            value={reviewName}
            onChange={(e) => setReviewName(e.target.value)}
          />
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#183B2B]">Rating</label>
            <select
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="w-full rounded-lg border border-[#E9DDC8] px-3 py-2 text-sm"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>{n} ★</option>
              ))}
            </select>
          </div>
          <Textarea
            label={locale === 'ar' ? 'تعليقك' : 'Comment'}
            required
            rows={3}
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
          />
          <Button type="submit">{t.common.save}</Button>
        </form>
      </section>

      {/* Related Products */}
      {product.relatedProducts?.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold text-[#183B2B]">{t.product.related}</h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {product.relatedProducts.map((rp: any) => (
              <ProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Viewed */}
      {recentSlugs.length > 0 && (
        <section className="mt-12 border-t border-[#E9DDC8] pt-8">
          <h3 className="font-display text-lg font-semibold text-[#183B2B]">
            {locale === 'ar' ? 'شاهدت مؤخراً' : 'Recently Viewed'}
          </h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {recentSlugs.map((rs) => (
              <Link
                key={rs}
                to={`/products/${rs}`}
                className="rounded-xl border border-[#E9DDC8] bg-white px-4 py-2 text-xs font-semibold text-[#183B2B] hover:border-[#C99A36]"
              >
                {rs.replace(/-/g, ' ').toUpperCase()}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Packaging & QR Modal */}
      <Modal open={qrOpen} onClose={() => setQrOpen(false)} title={t.product.qrTitle} maxWidth="max-w-md">
        <div className="space-y-4 text-center">
          <div className="rounded-2xl border-2 border-[#183B2B] bg-[#F8F5EE] p-5 text-start">
            <div className="flex items-center justify-between border-b border-[#E9DDC8] pb-3">
              <span className="font-display text-lg font-bold tracking-widest text-[#183B2B]">SPICORA</span>
              <Badge variant="forest">{locale === 'ar' ? variant?.weightLabelAr : variant?.weightLabelEn}</Badge>
            </div>
            <div className="mt-3 font-display text-xl font-bold text-[#183B2B]">{name}</div>
            <div className="mt-1 text-xs text-[#79563C]">{ingredients}</div>
            <div className="mt-3 text-[11px] text-[#79563C]">
              MFD: [MFD_PLACEHOLDER] • EXP: [EXP_PLACEHOLDER] • Batch: [BATCH_NO]
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-dashed border-[#183B2B]/30 pt-3">
              <div className="rounded border border-dashed border-[#183B2B] px-3 py-2 font-mono text-[10px]">
                [BARCODE EAN-13]
              </div>
              <QRCodeSVG value={window.location.href} size={64} fgColor="#183B2B" />
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};
