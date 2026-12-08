import React from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Search, SlidersHorizontal } from 'lucide-react';
import { useLanguage } from '../../contexts/AppContexts';
import { apiRequest } from '../../lib/api';
import { ProductCard, ProductDTO } from '../../components/product/ProductCard';
import { SEOHead } from '../../components/seo/SEOHead';
import { Button, EmptyState, Select, Skeleton } from '../../components/ui/Primitives';

export const ShopPage: React.FC = () => {
  const { slug: routeCategorySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { locale, t } = useLanguage();

  const search = searchParams.get('q') ?? searchParams.get('search') ?? '';
  const category = routeCategorySlug ?? searchParams.get('category') ?? '';
  const weight = searchParams.get('weight') ?? '';
  const sort = searchParams.get('sort') ?? 'newest';
  const inStock = searchParams.get('inStock') === 'true';
  const discounted = searchParams.get('discounted') === 'true';
  const featured = searchParams.get('featured') === 'true';
  const page = Number(searchParams.get('page') ?? '1');

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (!value) next.delete(key);
    else next.set(key, value);
    if (key !== 'page') next.set('page', '1');
    setSearchParams(next);
  };

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await apiRequest<any[]>('/categories')).data,
  });

  const queryString = new URLSearchParams({
    page: String(page),
    limit: '12',
    sort,
    ...(search ? { search } : {}),
    ...(category ? { category } : {}),
    ...(weight ? { weight } : {}),
    ...(inStock ? { inStock: 'true' } : {}),
    ...(discounted ? { discounted: 'true' } : {}),
    ...(featured ? { featured: 'true' } : {}),
  }).toString();

  const { data: result, isLoading } = useQuery({
    queryKey: ['products-list', queryString],
    queryFn: async () => apiRequest<ProductDTO[]>(`/products?${queryString}`),
  });

  const products = result?.data ?? [];
  const meta = result?.meta ?? { page: 1, total: 0, totalPages: 1 };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SEOHead title={t.shop.title} canonicalPath="/shop" />

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E9DDC8] pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#183B2B]">{t.shop.title}</h1>
          <p className="mt-1 text-sm text-[#79563C]">
            {t.shop.showing} {products.length} {t.shop.of} {meta.total} {t.shop.products}
          </p>
        </div>

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#79563C]" />
            <input
              type="text"
              value={search}
              onChange={(e) => updateParam('q', e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              className="w-full rounded-lg border border-[#E9DDC8] bg-white py-2 ps-9 pe-3 text-sm focus:border-[#183B2B] focus:outline-none"
            />
          </div>

          <Select value={sort} onChange={(e) => updateParam('sort', e.target.value)} className="w-full sm:w-48">
            <option value="newest">{t.shop.sortNewest}</option>
            <option value="price_asc">{t.shop.sortPriceAsc}</option>
            <option value="price_desc">{t.shop.sortPriceDesc}</option>
            <option value="popular">{t.shop.sortPopular}</option>
            <option value="best_sellers">{t.shop.sortBest}</option>
          </Select>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-4">
        {/* Filter Sidebar */}
        <aside className="space-y-6 rounded-2xl border border-[#E9DDC8] bg-white p-5 self-start">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-display text-lg font-semibold text-[#183B2B]">
              <SlidersHorizontal className="h-4 w-4 text-[#C99A36]" />
              {t.shop.filters}
            </span>
            <button
              onClick={() => setSearchParams({})}
              className="text-xs font-semibold text-[#79563C] hover:text-[#183B2B] cursor-pointer"
            >
              {t.shop.clearFilters}
            </button>
          </div>

          {!routeCategorySlug && (
            <div>
              <label className="mb-2 block text-xs font-semibold text-[#183B2B]">{t.nav.categories}</label>
              <Select value={category} onChange={(e) => updateParam('category', e.target.value)}>
                <option value="">{t.shop.allCategories}</option>
                {(categories ?? []).map((c) => (
                  <option key={c.id} value={c.slug}>
                    {locale === 'ar' ? c.nameAr : c.nameEn}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <div>
            <label className="mb-2 block text-xs font-semibold text-[#183B2B]">{t.shop.weight}</label>
            <Select value={weight} onChange={(e) => updateParam('weight', e.target.value)}>
              <option value="">{t.shop.allWeights}</option>
              <option value="50">50g</option>
              <option value="100">100g</option>
              <option value="250">250g</option>
              <option value="500">500g</option>
              <option value="1000">1kg</option>
            </Select>
          </div>

          <div className="space-y-2.5 pt-2">
            <label className="flex items-center gap-2 text-sm text-[#183B2B] cursor-pointer">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => updateParam('inStock', e.target.checked ? 'true' : null)}
                className="accent-[#183B2B]"
              />
              <span>{t.shop.inStockOnly}</span>
            </label>
            <label className="flex items-center gap-2 text-sm text-[#183B2B] cursor-pointer">
              <input
                type="checkbox"
                checked={discounted}
                onChange={(e) => updateParam('discounted', e.target.checked ? 'true' : null)}
                className="accent-[#183B2B]"
              />
              <span>{t.shop.discountsOnly}</span>
            </label>
          </div>
        </aside>

        {/* Products Grid */}
        <div className="lg:col-span-3">
          {isLoading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-80" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              title={t.shop.noResults}
              action={
                <Button variant="outline" onClick={() => setSearchParams({})}>
                  {t.shop.clearFilters}
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>

              {meta.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  {Array.from({ length: meta.totalPages }).map((_, idx) => {
                    const pNum = idx + 1;
                    return (
                      <Button
                        key={pNum}
                        size="sm"
                        variant={pNum === page ? 'primary' : 'outline'}
                        onClick={() => updateParam('page', String(pNum))}
                      >
                        {pNum}
                      </Button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
