import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ArrowLeft, Award, CheckCircle2, Leaf, PackageCheck, ShieldCheck, Sparkles } from 'lucide-react';
import { useLanguage } from '../../contexts/AppContexts';
import { apiRequest } from '../../lib/api';
import { ProductCard, ProductDTO } from '../../components/product/ProductCard';
import { SEOHead } from '../../components/seo/SEOHead';
import { Button, Card, Skeleton } from '../../components/ui/Primitives';

export const HomePage: React.FC = () => {
  const { locale, dir, t } = useLanguage();
  const Arrow = dir === 'rtl' ? ArrowLeft : ArrowRight;

  const { data: categories, isLoading: catLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await apiRequest<any[]>('/categories')).data,
  });

  const { data: bestSellers, isLoading: bestLoading } = useQuery({
    queryKey: ['products', 'best-sellers'],
    queryFn: async () => (await apiRequest<ProductDTO[]>('/products?bestSeller=true&limit=4')).data,
  });

  const { data: featured, isLoading: featLoading } = useQuery({
    queryKey: ['products', 'featured'],
    queryFn: async () => (await apiRequest<ProductDTO[]>('/products?featured=true&limit=4')).data,
  });

  return (
    <>
      <SEOHead
        title={locale === 'ar' ? 'الرئيسية — فن النكهة الأصيلة' : 'The Art of Pure Flavors'}
        canonicalPath="/"
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'SPICORA',
          description: t.hero.description,
        }}
      />

      {/* C. Hero Section */}
      <section className="relative overflow-hidden bg-[#10291F] text-[#F8F5EE]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="relative z-10">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#C99A36]/40 bg-[#183B2B] px-3.5 py-1 text-xs font-semibold text-[#C99A36]">
              <Leaf className="h-3.5 w-3.5" />
              {t.hero.badge}
            </span>
            <h1 className="mt-5 font-display text-4xl font-bold leading-tight tracking-tight text-[#F8F5EE] sm:text-5xl lg:text-6xl">
              {t.hero.headline}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#E9DDC8]/90 sm:text-lg">
              {t.hero.description}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop">
                <Button variant="gold" size="lg">
                  <span>{t.hero.shopNow}</span>
                  <Arrow className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/story">
                <Button
                  variant="outline"
                  size="lg"
                  className="border-[#E9DDC8]/40 text-[#F8F5EE] hover:bg-[#F8F5EE]/10"
                >
                  {t.hero.exploreStory}
                </Button>
              </Link>
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-3xl border border-[#C99A36]/30 shadow-2xl">
              <img
                src={`${import.meta.env.BASE_URL}images/hero-spices.jpg`}
                alt="SPICORA Spices & Herbs"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* D. Shop By Category */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold text-[#183B2B]">{t.home.shopByCategory}</h2>
            <p className="mt-2 text-sm text-[#79563C]">{t.home.shopByCategorySub}</p>
          </div>
          <Link to="/categories" className="inline-flex items-center gap-1 text-sm font-semibold text-[#183B2B] hover:text-[#C99A36]">
            <span>{t.nav.categories}</span>
            <Arrow className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {catLoading
            ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48" />)
            : (categories ?? []).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/categories/${cat.slug}`}
                  className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-[#E9DDC8] bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-[#C99A36] hover:shadow-md"
                >
                  <img
                    src={cat.imageUrl || '/images/cat-whole-spices.jpg'}
                    alt={locale === 'ar' ? cat.nameAr : cat.nameEn}
                    className="h-24 w-24 shrink-0 rounded-xl object-cover"
                  />
                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#183B2B] group-hover:text-[#C99A36]">
                      {locale === 'ar' ? cat.nameAr : cat.nameEn}
                    </h3>
                    <p className="mt-1 text-xs text-[#79563C] line-clamp-2">
                      {locale === 'ar' ? cat.descriptionAr : cat.descriptionEn}
                    </p>
                    <span className="mt-2 inline-block text-xs font-semibold text-[#183B2B]">
                      {cat.productCount} {t.shop.products}
                    </span>
                  </div>
                </Link>
              ))}
        </div>
      </section>

      {/* E. Best Sellers */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold text-[#183B2B]">{t.home.bestSellers}</h2>
            <p className="mt-2 text-sm text-[#79563C]">{t.home.bestSellersSub}</p>
          </div>
          <Link to="/shop?sort=best_sellers" className="text-sm font-semibold text-[#183B2B] hover:text-[#C99A36]">
            {t.hero.shopNow}
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {bestLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-80" />)
            : (bestSellers ?? []).map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* F. Brand Story & G. Manufacturing Excellence */}
      <section className="my-12 bg-[#183B2B] py-16 text-[#F8F5EE]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#C99A36]">
                {t.brandName} • {t.tagline}
              </span>
              <h2 className="mt-3 font-display text-3xl font-bold sm:text-4xl">{t.home.brandStoryTitle}</h2>
              <p className="mt-4 text-sm leading-relaxed text-[#E9DDC8]/90 sm:text-base">
                {t.home.brandStoryBody}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/manufacturing">
                  <Button variant="gold">{t.nav.quality}</Button>
                </Link>
                <Link to="/about">
                  <Button variant="outline" className="border-[#E9DDC8]/35 text-[#F8F5EE] hover:bg-white/10">
                    {t.nav.about}
                  </Button>
                </Link>
              </div>
            </div>

            <div>
              <h3 className="font-display text-xl font-semibold text-[#C99A36]">{t.home.manufacturingTitle}</h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {t.home.manufacturingSteps.map((step, idx) => (
                  <div key={idx} className="rounded-xl border border-[#E9DDC8]/15 bg-[#10291F] p-4">
                    <div className="font-display text-base font-semibold text-[#F8F5EE]">{step.title}</div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#E9DDC8]/80">{step.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* H. Why Choose SPICORA */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-display text-3xl font-bold text-[#183B2B]">{t.home.whyTitle}</h2>
          <p className="mt-2 text-xs text-[#79563C]">{t.home.whyNote}</p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[Leaf, PackageCheck, ShieldCheck, Award, Sparkles].map((Icon, i) => (
            <Card key={i} className="flex flex-col items-center p-5 text-center">
              <div className="rounded-full bg-[#E9DDC8]/60 p-3 text-[#183B2B]">
                <Icon className="h-6 w-6 text-[#C99A36]" />
              </div>
              <div className="mt-3 text-sm font-semibold text-[#183B2B]">{t.home.whyItems[i]}</div>
            </Card>
          ))}
        </div>
      </section>

      {/* I. Featured Products */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold text-[#183B2B]">{t.home.featured}</h2>
            <p className="mt-2 text-sm text-[#79563C]">{t.home.featuredSub}</p>
          </div>
          <Link to="/shop?featured=true" className="text-sm font-semibold text-[#183B2B] hover:text-[#C99A36]">
            {t.hero.shopNow}
          </Link>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featLoading
            ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-80" />)
            : (featured ?? []).map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* J. Demonstration Reviews */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#E9DDC8] bg-white p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold text-[#183B2B]">{t.home.reviewsTitle}</h2>
            <span className="rounded-full bg-[#E9DDC8] px-3 py-1 text-xs font-medium text-[#79563C]">
              {t.home.reviewsNote}
            </span>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {[
              {
                name: locale === 'ar' ? 'مراجعة تجريبية ١' : 'Demo Review #1',
                text:
                  locale === 'ar'
                    ? 'مثال تقييم: تغليف محكم ورائحة قوية للكمون والفلفل الأسود.'
                    : 'Demo review placeholder: Sealed pouches preserve strong aroma upon opening.',
              },
              {
                name: locale === 'ar' ? 'مراجعة تجريبية ٢' : 'Demo Review #2',
                text:
                  locale === 'ar'
                    ? 'مثال تقييم: تنوع الأوزان من ٥٠ جم إلى ١ كجم عملي جداً.'
                    : 'Demo review placeholder: Flexible 50g to 1kg weight options fit both home and chef kitchens.',
              },
              {
                name: locale === 'ar' ? 'مراجعة تجريبية ٣' : 'Demo Review #3',
                text:
                  locale === 'ar'
                    ? 'مثال تقييم: خلطة السبع بهارات متوازنة ونظيفة.'
                    : 'Demo review placeholder: Balanced Seven Spices blend with clean ingredient transparency.',
              },
            ].map((r, i) => (
              <div key={i} className="rounded-2xl border border-[#E9DDC8] bg-[#F8F5EE]/60 p-5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#C99A36]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{r.name}</span>
                </div>
                <p className="mt-2 text-sm text-[#183B2B]">{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};
