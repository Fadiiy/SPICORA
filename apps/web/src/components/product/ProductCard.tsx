import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, QrCode, ShoppingBag, Star } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useCart, useLanguage, useToast } from '../../contexts/AppContexts';
import { Badge, Button, Modal } from '../ui/Primitives';

export interface ProductDTO {
  id: string;
  slug: string;
  skuPrefix: string;
  nameEn: string;
  nameAr: string;
  shortDescriptionEn: string;
  shortDescriptionAr: string;
  discountPercent: number;
  isDemo: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  rating: number;
  reviewCount: number;
  category?: { slug: string; nameEn: string; nameAr: string } | null;
  images: Array<{ url: string; altEn?: string; altAr?: string }>;
  variants: Array<{
    id: string;
    sku: string;
    weightGrams: number;
    weightLabelEn: string;
    weightLabelAr: string;
    priceEgp: number;
    compareAtPriceEgp?: number | null;
    referencePriceEgp?: number | null;
    isAvailable: boolean;
    stockQuantity: number;
  }>;
}

export const ProductCard: React.FC<{ product: ProductDTO }> = ({ product }) => {
  const { locale, t, formatPrice } = useLanguage();
  const { addToCart, wishlistIds, toggleWishlist } = useCart();
  const { notify } = useToast();

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [adding, setAdding] = useState(false);

  const variant = product.variants[selectedIdx] ?? product.variants[0];
  const name = locale === 'ar' ? product.nameAr : product.nameEn;
  const shortDesc = locale === 'ar' ? product.shortDescriptionAr : product.shortDescriptionEn;
  const catName = product.category ? (locale === 'ar' ? product.category.nameAr : product.category.nameEn) : '';
  const isWishlisted = wishlistIds.includes(product.id);

  const basePrice = variant?.priceEgp ?? 0;
  const effectivePrice =
    product.discountPercent > 0
      ? Math.round(basePrice * (1 - product.discountPercent / 100) * 100) / 100
      : basePrice;

  const handleAdd = async () => {
    if (!variant) return;
    setAdding(true);
    try {
      await addToCart(variant.id, 1);
      notify(locale === 'ar' ? `تمت إضافة ${name} إلى السلة` : `${name} added to cart`);
    } catch (err: any) {
      notify(err.message || 'Could not add to cart', 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <>
      <div className="card-luxury group flex flex-col overflow-hidden rounded-2xl border border-[#E9DDC8] bg-white">
        {/* Image & Badges */}
        <div className="relative aspect-[4/3] overflow-hidden bg-[#F8F5EE]">
          <Link to={`/products/${product.slug}`} className="block h-full w-full">
            <img
              src={product.images[0]?.url || '/images/cat-whole-spices.jpg'}
              alt={name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            />
          </Link>

          <div className="absolute start-3 top-3 flex flex-wrap gap-1.5">
            {product.discountPercent > 0 && (
              <Badge variant="gold" className="shadow-sm">-{product.discountPercent}%</Badge>
            )}
            {product.isBestSeller && (
              <Badge variant="forest" className="shadow-sm text-[10px]">
                {locale === 'ar' ? 'الأكثر مبيعاً' : 'Best Seller'}
              </Badge>
            )}
          </div>

          <div className="absolute end-3 top-3 flex flex-col gap-1.5 transition-all duration-300 opacity-95 group-hover:opacity-100">
            <button
              onClick={() => toggleWishlist(product.id)}
              aria-label="Toggle wishlist"
              className={`rounded-full p-2 shadow-md border transition-all duration-200 hover:scale-110 cursor-pointer ${
                isWishlisted
                  ? 'border-[#C99A36] bg-[#C99A36] text-[#10291F]'
                  : 'border-[#E9DDC8] bg-white/95 text-[#183B2B] hover:bg-[#C99A36] hover:text-[#10291F]'
              }`}
            >
              <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
            <button
              onClick={() => setQuickViewOpen(true)}
              aria-label={t.product.quickView}
              className="rounded-full border border-[#E9DDC8] bg-white/95 p-2 text-[#183B2B] shadow-md transition-all duration-200 hover:scale-110 hover:bg-[#C99A36] hover:text-[#10291F] cursor-pointer"
            >
              <Eye className="h-4 w-4" />
            </button>
            <button
              onClick={() => setQrOpen(true)}
              aria-label="QR Code"
              className="rounded-full border border-[#E9DDC8] bg-white/95 p-2 text-[#183B2B] shadow-md transition-all duration-200 hover:scale-110 hover:bg-[#C99A36] hover:text-[#10291F] cursor-pointer"
            >
              <QrCode className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-center justify-between text-xs text-[#79563C]">
            <span>{catName}</span>
            {product.rating > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold text-[#183B2B]">
                <Star className="h-3.5 w-3.5 fill-[#C99A36] text-[#C99A36]" />
                {product.rating}
              </span>
            )}
          </div>

          <Link
            to={`/products/${product.slug}`}
            className="mt-1.5 font-display text-lg font-semibold text-[#183B2B] line-clamp-1 hover:text-[#C99A36]"
          >
            {name}
          </Link>

          <p className="mt-1 text-xs text-[#79563C] line-clamp-2">{shortDesc}</p>

          {/* Weight Pills */}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {product.variants.map((v, idx) => (
              <button
                key={v.id}
                onClick={() => setSelectedIdx(idx)}
                className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  idx === selectedIdx
                    ? 'border-[#183B2B] bg-[#183B2B] text-[#F8F5EE]'
                    : 'border-[#E9DDC8] bg-[#F8F5EE] text-[#183B2B] hover:border-[#C99A36]'
                }`}
              >
                {locale === 'ar' ? v.weightLabelAr : v.weightLabelEn}
              </button>
            ))}
          </div>

          {/* Price + CTA */}
          <div className="mt-auto flex items-center justify-between gap-2 pt-4">
            <div>
              <div className="text-base font-bold text-[#183B2B] tabular-nums">
                {formatPrice(effectivePrice)}
              </div>
              {product.discountPercent > 0 && (
                <div className="text-xs text-[#79563C] line-through tabular-nums">
                  {formatPrice(basePrice)}
                </div>
              )}
            </div>

            <Button
              size="sm"
              loading={adding}
              disabled={!variant?.isAvailable}
              onClick={handleAdd}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>{variant?.isAvailable ? t.product.addToCart : t.product.outOfStock}</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Quick View Modal */}
      <Modal open={quickViewOpen} onClose={() => setQuickViewOpen(false)} title={name} maxWidth="max-w-2xl">
        <div className="grid gap-6 sm:grid-cols-2">
          <img
            src={product.images[0]?.url || '/images/cat-whole-spices.jpg'}
            alt={name}
            className="aspect-square w-full rounded-xl object-cover border border-[#E9DDC8]"
          />
          <div className="flex flex-col">
            <Badge variant="beige" className="self-start">{catName}</Badge>
            <p className="mt-3 text-sm leading-relaxed text-[#79563C]">{shortDesc}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {product.variants.map((v, idx) => (
                <button
                  key={v.id}
                  onClick={() => setSelectedIdx(idx)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    idx === selectedIdx
                      ? 'border-[#183B2B] bg-[#183B2B] text-[#F8F5EE]'
                      : 'border-[#E9DDC8] bg-white text-[#183B2B]'
                  }`}
                >
                  {locale === 'ar' ? v.weightLabelAr : v.weightLabelEn}
                </button>
              ))}
            </div>
            <div className="mt-4 text-2xl font-bold text-[#183B2B] tabular-nums">
              {formatPrice(effectivePrice)}
            </div>
            <div className="mt-auto flex gap-2 pt-6">
              <Button onClick={handleAdd} loading={adding} className="flex-1">
                {t.product.addToCart}
              </Button>
              <Link to={`/products/${product.slug}`} onClick={() => setQuickViewOpen(false)}>
                <Button variant="outline">{t.product.viewDetails}</Button>
              </Link>
            </div>
          </div>
        </div>
      </Modal>

      {/* QR Code & Packaging Preview Modal */}
      <Modal open={qrOpen} onClose={() => setQrOpen(false)} title={t.product.qrTitle} maxWidth="max-w-sm">
        <div className="flex flex-col items-center text-center">
          <div className="rounded-2xl border border-[#E9DDC8] bg-white p-5">
            <QRCodeSVG
              value={`${window.location.origin}/products/${product.slug}`}
              size={160}
              fgColor="#183B2B"
              bgColor="#FFFFFF"
            />
          </div>
          <p className="mt-3 text-sm font-semibold text-[#183B2B]">{name}</p>
          <p className="mt-1 text-xs text-[#79563C]">{variant?.sku}</p>
        </div>
      </Modal>
    </>
  );
};
