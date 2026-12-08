import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Globe,
  Heart,
  Menu,
  Moon,
  Search,
  ShoppingBag,
  Sun,
  User,
  X,
  ShieldCheck,
  Sparkles,
  MessageCircle,
} from 'lucide-react';
import { useAuth, useCart, useLanguage, useTheme, useToast } from '../../contexts/AppContexts';
import { apiRequest } from '../../lib/api';
import { getAnalyticsConsent, setAnalyticsConsent } from '../../lib/analytics';
import { Logo } from '../ui/Logo';

export const StoreLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { locale, t, toggleLocale, formatPrice } = useLanguage();
  const { theme, toggleTheme } = useTheme();
  const { cart, wishlistIds } = useCart();
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [consent, setConsent] = useState(() => getAnalyticsConsent());

  const { data: announcement } = useQuery({
    queryKey: ['announcement-banner'],
    queryFn: async () => {
      const { data } = await apiRequest<any[]>('/banners?placement=ANNOUNCEMENT');
      return data[0] ?? null;
    },
  });

  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: async () => {
      const { data } = await apiRequest<Record<string, string>>('/settings/public');
      return data;
    },
  });

  const { data: suggestions } = useQuery({
    queryKey: ['search-suggestions', searchQuery],
    enabled: searchQuery.trim().length >= 2,
    queryFn: async () => {
      const { data } = await apiRequest<any[]>(
        `/products/suggestions?q=${encodeURIComponent(searchQuery.trim())}`
      );
      return data;
    },
  });

  const cartCount = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const brandName = settings?.brand_name || t.brandName;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchOpen(false);
    navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    try {
      await apiRequest('/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsletterEmail.trim(), locale }),
      });
      setNewsletterEmail('');
      notify(t.home.subscribedMsg);
    } catch (err: any) {
      notify(err.message || 'Subscription failed', 'error');
    }
  };

  const navLinks = [
    { to: '/', label: t.nav.home },
    { to: '/shop', label: t.nav.shop },
    { to: '/categories', label: t.nav.categories },
    { to: '/about', label: t.nav.about },
    { to: '/quality', label: t.nav.quality },
    { to: '/recipes', label: t.nav.recipes },
    { to: '/contact', label: t.nav.contact },
  ];

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-[#F8F5EE] text-[#10291F]">
      {/* Announcement Bar */}
      <div className="bg-[#10291F] px-4 py-2 text-center text-xs font-medium text-[#E9DDC8]">
        <Link to={announcement?.ctaUrl || '/shop'} className="hover:text-[#C99A36] transition-colors">
          {announcement
            ? locale === 'ar'
              ? announcement.titleAr
              : announcement.titleEn
            : locale === 'ar'
            ? 'شحن مجاني للطلبات فوق ٧٥٠ ج.م في القاهرة الكبرى'
            : 'Free shipping in Greater Cairo on orders over 750 EGP'}
        </Link>
      </div>

      {/* Main Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#E9DDC8] bg-[#F8F5EE]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-6 sm:py-3.5 lg:px-8">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 sm:p-2 text-[#183B2B] hover:bg-[#E9DDC8]/50 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <Link to="/" className="shrink-0">
              <Logo brandName={brandName} />
            </Link>
          </div>

          <nav className="hidden items-center gap-7 lg:flex">
            {navLinks.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="nav-link-luxury text-sm font-semibold text-[#183B2B]"
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setSearchOpen((v) => !v)}
              className="rounded-lg p-1.5 sm:p-2 text-[#183B2B] hover:bg-[#E9DDC8]/60 cursor-pointer"
              aria-label="Search"
            >
              <Search className="h-5 w-5" />
            </button>

            <button
              onClick={toggleTheme}
              className="rounded-lg border border-[#E9DDC8] bg-white p-1.5 sm:p-2 text-[#183B2B] hover:border-[#C99A36] cursor-pointer"
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={theme === 'dark' ? (locale === 'ar' ? 'الوضع النهاري' : 'Light Mode') : (locale === 'ar' ? 'الوضع الليلي' : 'Dark Mode')}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-[#C99A36]" /> : <Moon className="h-4 w-4 text-[#183B2B]" />}
            </button>

            <button
              onClick={toggleLocale}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#E9DDC8] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#183B2B] hover:border-[#C99A36] cursor-pointer"
              title="Switch Language"
            >
              <Globe className="h-3.5 w-3.5 text-[#C99A36]" />
              <span>{locale === 'en' ? 'العربية' : 'EN'}</span>
            </button>

            <Link
              to="/wishlist"
              className="relative hidden sm:inline-flex rounded-lg p-2 text-[#183B2B] hover:bg-[#E9DDC8]/60"
              aria-label={t.nav.wishlist}
            >
              <Heart className="h-5 w-5" />
              {wishlistIds.length > 0 && (
                <span className="absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C99A36] px-1 text-[10px] font-bold text-[#10291F]">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <Link
              to={user ? '/account' : '/account/login'}
              className="hidden sm:inline-flex rounded-lg p-2 text-[#183B2B] hover:bg-[#E9DDC8]/60"
              aria-label={t.nav.account}
            >
              <User className="h-5 w-5" />
            </Link>

            <Link
              to="/cart"
              className="relative inline-flex items-center gap-1.5 rounded-lg bg-[#183B2B] px-2.5 py-1.5 sm:px-3 sm:py-2 text-xs font-semibold text-[#F8F5EE] hover:bg-[#10291F]"
            >
              <ShoppingBag className="h-4 w-4 text-[#C99A36]" />
              <span className="hidden md:inline">{t.nav.cart}</span>
              <span className="rounded-full bg-[#C99A36] px-1.5 py-0.5 text-[10px] font-bold text-[#10291F] tabular-nums">
                {cartCount}
              </span>
            </Link>
          </div>
        </div>

        {/* Expandable Search Bar with Live Suggestions */}
        {searchOpen && (
          <div className="border-t border-[#E9DDC8] bg-white px-4 py-3">
            <form onSubmit={handleSearchSubmit} className="relative mx-auto max-w-2xl">
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="w-full rounded-xl border border-[#E9DDC8] bg-[#F8F5EE] py-2.5 ps-4 pe-12 text-sm focus:border-[#183B2B] focus:outline-none"
              />
              <button
                type="submit"
                className="absolute end-2 top-1/2 -translate-y-1/2 rounded-lg bg-[#183B2B] p-1.5 text-[#F8F5EE]"
              >
                <Search className="h-4 w-4" />
              </button>

              {suggestions && suggestions.length > 0 && (
                <div className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-[#E9DDC8] bg-white shadow-xl">
                  {suggestions.map((s) => (
                    <Link
                      key={s.id}
                      to={`/products/${s.slug}`}
                      onClick={() => setSearchOpen(false)}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm hover:bg-[#F8F5EE]"
                    >
                      <span className="font-medium text-[#183B2B]">
                        {locale === 'ar' ? s.nameAr : s.nameEn}
                      </span>
                      <span className="text-xs font-semibold text-[#C99A36] tabular-nums">
                        {formatPrice(s.startingPriceEgp)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </form>
          </div>
        )}
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#10291F]/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 flex w-72 flex-col bg-[#F8F5EE] p-6 shadow-2xl">
            <div className="mb-6 flex items-center justify-between">
              <Logo brandName={brandName} />
              <button onClick={() => setMobileOpen(false)} className="p-1 text-[#183B2B]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mb-4 flex items-center gap-2 border-b border-[#E9DDC8] pb-4">
              <button
                onClick={toggleLocale}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E9DDC8] bg-white px-3 py-2 text-xs font-semibold text-[#183B2B] cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5 text-[#C99A36]" />
                <span>{locale === 'en' ? 'العربية' : 'English'}</span>
              </button>
              <Link
                to="/wishlist"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-1 rounded-lg border border-[#E9DDC8] bg-white px-3 py-2 text-xs font-semibold text-[#183B2B]"
              >
                <Heart className="h-3.5 w-3.5 text-[#C99A36]" />
                <span>{wishlistIds.length}</span>
              </Link>
              <Link
                to={user ? '/account' : '/account/login'}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center rounded-lg border border-[#E9DDC8] bg-white px-3 py-2 text-xs font-semibold text-[#183B2B]"
              >
                <User className="h-3.5 w-3.5 text-[#C99A36]" />
              </Link>
            </div>
            <div className="flex flex-col gap-2 overflow-y-auto">
              {navLinks.map((l) => (
                <Link
                  key={l.to}
                  to={l.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-[#183B2B] hover:bg-[#E9DDC8]/50"
                >
                  {l.label}
                </Link>
              ))}
              <hr className="my-2 border-[#E9DDC8]" />
              <Link to="/spice-finder" onClick={() => setMobileOpen(false)} className="px-3 py-2 text-sm font-medium text-[#79563C]">
                {t.nav.spiceFinder}
              </Link>
              <Link to="/track-order" onClick={() => setMobileOpen(false)} className="px-3 py-2 text-sm font-medium text-[#79563C]">
                {t.nav.trackOrder}
              </Link>
              <Link to="/admin" onClick={() => setMobileOpen(false)} className="px-3 py-2 text-sm font-medium text-[#183B2B]">
                {t.nav.admin}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="mt-12 sm:mt-16 border-t border-[#183B2B]/15 bg-[#10291F] text-[#E9DDC8]">
        <div className="mx-auto grid max-w-7xl gap-8 sm:gap-10 px-4 py-10 sm:px-6 sm:py-14 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
          <div>
            <Logo tone="light" brandName={brandName} />
            <p className="mt-4 text-sm leading-relaxed text-[#E9DDC8]/80">
              {locale === 'ar'
                ? 'علامة متخصصة في تصنيع وتعبئة التوابل والأعشاب الطبيعية وفق معايير الجودة والنظافة.'
                : 'A spices and herbs manufacturing and packaging brand focused on purity, controlled milling, and protective packaging.'}
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#C99A36]/40 px-3 py-1 text-xs text-[#C99A36]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t.common.demoDisclaimer}</span>
            </div>
          </div>

          <div>
            <h4 className="font-display text-base font-semibold text-[#F8F5EE]">{t.nav.categories}</h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/categories/whole-spices" className="footer-link-luxury">{locale === 'ar' ? 'توابل حصى' : 'Whole Spices'}</Link></li>
              <li><Link to="/categories/ground-spices" className="footer-link-luxury">{locale === 'ar' ? 'توابل مطحونة' : 'Ground Spices'}</Link></li>
              <li><Link to="/categories/dried-herbs" className="footer-link-luxury">{locale === 'ar' ? 'أعشاب مجففة' : 'Dried Herbs'}</Link></li>
              <li><Link to="/categories/spice-blends" className="footer-link-luxury">{locale === 'ar' ? 'خلطات التوابل' : 'Spice Blends'}</Link></li>
              <li><Link to="/categories/premium-collections" className="footer-link-luxury">{locale === 'ar' ? 'مجموعات مختارة' : 'Premium Collections'}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-base font-semibold text-[#F8F5EE]">
              {locale === 'ar' ? 'خدمة العملاء' : 'Customer Service'}
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li><Link to="/track-order" className="footer-link-luxury">{t.nav.trackOrder}</Link></li>
              <li><Link to="/spice-finder" className="footer-link-luxury">{t.nav.spiceFinder}</Link></li>
              <li><Link to="/faq" className="footer-link-luxury">FAQ</Link></li>
              <li><Link to="/shipping-returns" className="footer-link-luxury">{locale === 'ar' ? 'الشحن والاسترجاع' : 'Shipping & Returns'}</Link></li>
              <li><Link to="/privacy-policy" className="footer-link-luxury">{locale === 'ar' ? 'سياسة الخصوصية' : 'Privacy Policy'}</Link></li>
              <li><Link to="/terms" className="footer-link-luxury">{locale === 'ar' ? 'الشروط والأحكام' : 'Terms & Conditions'}</Link></li>
              <li><Link to="/admin/login" className="footer-link-luxury text-[#C99A36]"><ShieldCheck className="h-3.5 w-3.5" /> {t.nav.admin}</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-base font-semibold text-[#F8F5EE]">{t.home.newsletterTitle}</h4>
            <p className="mt-2 text-xs text-[#E9DDC8]/75">{t.home.newsletterSub}</p>
            <form onSubmit={handleNewsletter} className="mt-4 flex gap-2">
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder={t.home.newsletterPlaceholder}
                className="w-full rounded-lg border border-[#E9DDC8]/25 bg-[#183B2B] px-3 py-2 text-xs text-[#F8F5EE] placeholder:text-[#E9DDC8]/50 focus:border-[#C99A36] focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-lg bg-[#C99A36] px-3.5 py-2 text-xs font-semibold text-[#10291F] hover:bg-[#b5892b] cursor-pointer"
              >
                {t.home.subscribe}
              </button>
            </form>
            <div className="mt-5 space-y-1.5 text-xs text-[#E9DDC8]/80">
              <div>info@spicora.com</div>
              <div className="flex flex-wrap items-center gap-3">
                <a href="tel:+201285233725" className="hover:text-[#C99A36] transition-colors">
                  <span dir="ltr" className="inline-block font-medium">01285233725</span>
                </a>
                <span>•</span>
                <a
                  href="https://wa.me/201285233725"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C99A36] hover:underline"
                >
                  {locale === 'ar' ? 'واتساب' : 'WhatsApp'}
                </a>
              </div>
              <div>{locale === 'ar' ? settings?.company_address_ar : settings?.company_address_en}</div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#E9DDC8]/15 px-4 py-6 text-center text-xs text-[#E9DDC8]/80 space-y-1.5">
          <div>
            {locale === 'ar'
              ? `© 2026 ${brandName}. جميع الحقوق محفوظة.`
              : `© 2026 ${brandName}. All Rights Reserved.`}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-[#E9DDC8]/90">
            <span>
              {locale === 'ar'
                ? 'تصميم وتطوير: م. فادي سمير (ENG: Fadi Samir)'
                : 'Designed & Developed by ENG: Fadi Samir'}
            </span>
            <span className="text-[#C99A36]">|</span>
            <a href="tel:+201285233725" className="font-semibold text-[#C99A36] hover:underline">
              <span dir="ltr" className="inline-block">01285233725</span>
            </a>
            <span className="text-[#E9DDC8]/40">•</span>
            <a
              href="https://wa.me/201285233725"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#C99A36] hover:underline"
            >
              {locale === 'ar' ? 'تواصل واتساب' : 'WhatsApp'}
            </a>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Support Button */}
      <a
        href="https://wa.me/201285233725"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp Support"
        className="fixed bottom-5 start-5 z-40 inline-flex items-center gap-2 rounded-full bg-[#183B2B] px-4 py-3 text-xs font-semibold text-[#F8F5EE] shadow-xl border border-[#C99A36]/60 hover:bg-[#10291F] transition-colors"
      >
        <MessageCircle className="h-4 w-4 text-[#C99A36]" />
        <span className="hidden sm:inline">
          {locale === 'ar' ? 'واتساب: ' : 'WhatsApp: '}
          <span dir="ltr" className="inline-block">01285233725</span>
        </span>
      </a>

      {/* Privacy & Analytics Consent Banner */}
      {consent === null && (
        <div className="fixed inset-x-0 bottom-0 z-50 border-t border-[#C99A36]/40 bg-[#10291F] px-4 py-4 text-[#F8F5EE] shadow-2xl">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 text-xs">
            <p className="max-w-2xl text-[#E9DDC8]">
              {locale === 'ar'
                ? 'نستخدم ملفات تعريف الارتباط الأساسية لتحسين تجربتك وحفظ سلة التسوق، ويمكنك قبول أو رفض تحليلات الأداء.'
                : 'We use essential cookies for cart & session persistence, and optional privacy-conscious analytics.'}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setAnalyticsConsent('declined');
                  setConsent('declined');
                }}
                className="rounded-lg border border-[#E9DDC8]/30 px-3 py-1.5 text-xs hover:bg-white/10 cursor-pointer"
              >
                {locale === 'ar' ? 'الأساسية فقط' : 'Essential Only'}
              </button>
              <button
                onClick={() => {
                  setAnalyticsConsent('accepted');
                  setConsent('accepted');
                }}
                className="rounded-lg bg-[#C99A36] px-3 py-1.5 text-xs font-semibold text-[#10291F] hover:bg-[#b5892b] cursor-pointer"
              >
                {locale === 'ar' ? 'موافق' : 'Accept'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
