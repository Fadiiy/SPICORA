import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChefHat, Clock, Mail, MapPin, Phone, Sparkles } from 'lucide-react';
import { useLanguage, useToast } from '../../contexts/AppContexts';
import { apiRequest } from '../../lib/api';
import { SEOHead } from '../../components/seo/SEOHead';
import { Alert, Badge, Button, Card, Input, Skeleton, Textarea } from '../../components/ui/Primitives';

export const CategoriesPage: React.FC = () => {
  const { locale, t } = useLanguage();
  const { data: categories, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await apiRequest<any[]>('/categories')).data,
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <SEOHead title={t.nav.categories} canonicalPath="/categories" />
      <h1 className="font-display text-3xl font-bold text-[#183B2B]">{t.nav.categories}</h1>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-56" />)
          : (categories ?? []).map((c) => (
              <Link key={c.id} to={`/categories/${c.slug}`}>
                <Card className="overflow-hidden transition-all hover:-translate-y-1 hover:shadow-md">
                  <img
                    src={c.imageUrl || '/images/cat-whole-spices.jpg'}
                    alt={locale === 'ar' ? c.nameAr : c.nameEn}
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <div className="p-5">
                    <h2 className="font-display text-xl font-bold text-[#183B2B]">
                      {locale === 'ar' ? c.nameAr : c.nameEn}
                    </h2>
                    <p className="mt-1 text-sm text-[#79563C]">
                      {locale === 'ar' ? c.descriptionAr : c.descriptionEn}
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
      </div>
    </div>
  );
};

export const CmsPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { locale } = useLanguage();
  const { data: page, isLoading } = useQuery({
    queryKey: ['cms-page', slug],
    queryFn: async () => (await apiRequest<any>(`/pages/${slug}`)).data,
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 space-y-4">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  const title = page ? (locale === 'ar' ? page.titleAr : page.titleEn) : slug;
  const content = page ? (locale === 'ar' ? page.contentAr : page.contentEn) : '';

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <SEOHead title={title} canonicalPath={`/${slug}`} />
      <Card className="p-8 sm:p-10">
        <h1 className="font-display text-3xl font-bold text-[#183B2B] sm:text-4xl">{title}</h1>
        <div className="mt-6 whitespace-pre-line text-base leading-relaxed text-[#10291F]/85">{content}</div>
      </Card>
    </div>
  );
};

export const FAQPage: React.FC = () => {
  const { locale } = useLanguage();
  const { data: faqs } = useQuery({
    queryKey: ['faqs'],
    queryFn: async () => (await apiRequest<any[]>('/faqs')).data,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <SEOHead title="FAQ" canonicalPath="/faq" />
      <h1 className="font-display text-3xl font-bold text-[#183B2B]">
        {locale === 'ar' ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
      </h1>
      <div className="mt-8 space-y-4">
        {(faqs ?? []).map((f) => (
          <Card key={f.id} className="p-6">
            <Badge variant="beige">{f.category}</Badge>
            <h2 className="mt-2 font-display text-lg font-semibold text-[#183B2B]">
              {locale === 'ar' ? f.questionAr : f.questionEn}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#79563C]">
              {locale === 'ar' ? f.answerAr : f.answerEn}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const ContactPage: React.FC = () => {
  const { locale, t } = useLanguage();
  const { notify } = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const { data: settings } = useQuery({
    queryKey: ['public-settings'],
    queryFn: async () => (await apiRequest<Record<string, string>>('/settings/public')).data,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await apiRequest('/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      notify(locale === 'ar' ? 'تم إرسال رسالتك بنجاح' : 'Your message has been sent');
    } catch (err: any) {
      notify(err.message || 'Failed to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <SEOHead title={t.nav.contact} canonicalPath="/contact" />
      <h1 className="font-display text-3xl font-bold text-[#183B2B]">{t.nav.contact}</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <Card className="space-y-5 p-6">
          <div className="flex items-start gap-3">
            <Phone className="h-5 w-5 text-[#C99A36]" />
            <div>
              <div className="text-xs font-semibold text-[#183B2B]">
                {locale === 'ar' ? 'الهاتف / واتساب' : 'Phone / WhatsApp'}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-[#79563C]">
                <a href="tel:+201285233725" className="font-semibold text-[#183B2B] hover:text-[#C99A36]">
                  <span dir="ltr" className="inline-block">01285233725</span>
                </a>
                <span>•</span>
                <a
                  href="https://wa.me/201285233725"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-semibold text-[#C99A36] hover:underline"
                >
                  {locale === 'ar' ? 'مراسلة واتساب' : 'Chat on WhatsApp'}
                </a>
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 text-[#C99A36]" />
            <div>
              <div className="text-xs font-semibold text-[#183B2B]">Email</div>
              <div className="text-sm text-[#79563C]">{settings?.contact_email || '[contact@spicora-placeholder.example]'}</div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-[#C99A36]" />
            <div>
              <div className="text-xs font-semibold text-[#183B2B]">Address</div>
              <div className="text-sm text-[#79563C]">
                {locale === 'ar'
                  ? settings?.company_address_ar || '[القاهرة، مصر — عنوان قابل للتعديل]'
                  : settings?.company_address_en || '[Cairo, Egypt — Address Placeholder]'}
              </div>
            </div>
          </div>
          <Alert variant="info">
            {locale === 'ar'
              ? 'بيانات التواصل الحالية قابلة للتعديل من لوحة التحكم عند الإطلاق الرسمي.'
              : 'Contact placeholders can be replaced anytime from Admin → Website Settings.'}
          </Alert>
        </Card>

        <Card className="p-6 lg:col-span-2">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label={t.auth.fullName} required value={name} onChange={(e) => setName(e.target.value)} />
              <Input label={t.auth.email} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label={t.auth.phone} value={phone} onChange={(e) => setPhone(e.target.value)} />
              <Input label={locale === 'ar' ? 'الموضوع' : 'Subject'} required value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>
            <Textarea label={locale === 'ar' ? 'الرسالة' : 'Message'} required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} />
            <Button type="submit" loading={sending}>{locale === 'ar' ? 'إرسال الرسالة' : 'Send Message'}</Button>
          </form>
        </Card>
      </div>
    </div>
  );
};

export const RecipeCornerPage: React.FC = () => {
  const { locale, t } = useLanguage();
  const { data: recipes } = useQuery({
    queryKey: ['recipes'],
    queryFn: async () => (await apiRequest<any[]>('/recipes')).data,
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <SEOHead title={t.nav.recipes} canonicalPath="/recipes" />
      <div className="flex items-center gap-3">
        <ChefHat className="h-8 w-8 text-[#C99A36]" />
        <h1 className="font-display text-3xl font-bold text-[#183B2B]">{t.nav.recipes}</h1>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {(recipes ?? []).map((r) => (
          <Card key={r.id} className="overflow-hidden">
            <img src={r.imageUrl || '/images/cat-spice-blends.jpg'} alt={locale === 'ar' ? r.titleAr : r.titleEn} className="h-52 w-full object-cover" />
            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="beige">{r.category}</Badge>
                <span className="inline-flex items-center gap-1 text-xs text-[#79563C]">
                  <Clock className="h-3.5 w-3.5" /> {r.prepTimeMinutes} min
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#183B2B]">
                {locale === 'ar' ? r.titleAr : r.titleEn}
              </h2>
              <p className="text-sm text-[#79563C]">{locale === 'ar' ? r.descriptionAr : r.descriptionEn}</p>
              <div className="rounded-xl bg-[#F8F5EE] p-3 text-xs">
                <strong>{t.product.ingredients}:</strong> {locale === 'ar' ? r.ingredientsAr : r.ingredientsEn}
              </div>
              <div className="whitespace-pre-line text-xs leading-relaxed text-[#183B2B]">
                {locale === 'ar' ? r.stepsAr : r.stepsEn}
              </div>
              <Link to="/shop" className="inline-block pt-2">
                <Button size="sm" variant="outline">{t.hero.shopNow}</Button>
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const SpiceFinderPage: React.FC = () => {
  const { locale, t } = useLanguage();
  const [foodType, setFoodType] = useState<'grills' | 'chicken' | 'seafood' | 'rice' | 'tea'>('grills');

  const recommendations: Record<string, { labelEn: string; labelAr: string; slugs: string[] }> = {
    grills: { labelEn: 'Charcoal Grills & Kebabs', labelAr: 'المشويات والكباب', slugs: ['grilled-food-seasoning', 'smoked-paprika', 'seven-spices-blend'] },
    chicken: { labelEn: 'Roasted & Crispy Chicken', labelAr: 'الدجاج المشوي والمقلي', slugs: ['chicken-seasoning', 'garlic-powder', 'dried-thyme'] },
    seafood: { labelEn: 'Fish & Seafood', labelAr: 'الأسماك والمأكولات البحرية', slugs: ['fish-seafood-seasoning', 'ground-cumin', 'ground-coriander'] },
    rice: { labelEn: 'Aromatic Rice & Biryani', labelAr: 'الأرز البسمتي والخلطات', slugs: ['ground-turmeric', 'green-cardamom-pods', 'cinnamon-sticks'] },
    tea: { labelEn: 'Herbal & Spiced Infusions', labelAr: 'المشروبات الدافئة والأعشاب', slugs: ['dried-mint', 'anise-seeds', 'dried-marjoram'] },
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <SEOHead title={t.nav.spiceFinder} canonicalPath="/spice-finder" />
      <div className="flex items-center gap-3">
        <Sparkles className="h-7 w-7 text-[#C99A36]" />
        <h1 className="font-display text-3xl font-bold text-[#183B2B]">{t.nav.spiceFinder}</h1>
      </div>
      <p className="mt-2 text-sm text-[#79563C]">
        {locale === 'ar' ? 'اختر نوع الطبق لاكتشاف التوابل والأعشاب المناسبة.' : 'Select a dish style to discover recommended SPICORA spices.'}
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {Object.entries(recommendations).map(([key, val]) => (
          <Button
            key={key}
            variant={foodType === key ? 'primary' : 'outline'}
            onClick={() => setFoodType(key as any)}
          >
            {locale === 'ar' ? val.labelAr : val.labelEn}
          </Button>
        ))}
      </div>

      <Card className="mt-8 p-6">
        <h2 className="font-display text-xl font-semibold text-[#183B2B]">
          {locale === 'ar' ? recommendations[foodType].labelAr : recommendations[foodType].labelEn}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {recommendations[foodType].slugs.map((s) => (
            <Link
              key={s}
              to={`/products/${s}`}
              className="rounded-xl border border-[#E9DDC8] bg-[#F8F5EE] p-4 text-sm font-semibold text-[#183B2B] hover:border-[#C99A36]"
            >
              {s.replace(/-/g, ' ').toUpperCase()}
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
};

export const NotFoundPage: React.FC = () => {
  const { locale, t } = useLanguage();
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <SEOHead title="404" />
      <div className="font-display text-7xl font-bold text-[#C99A36]">404</div>
      <h1 className="mt-4 font-display text-3xl font-bold text-[#183B2B]">
        {locale === 'ar' ? 'الصفحة غير موجودة' : 'Page Not Found'}
      </h1>
      <p className="mt-2 text-sm text-[#79563C]">
        {locale === 'ar' ? 'عذراً، لم نتمكن من العثور على الصفحة المطلوبة.' : 'The page you are looking for does not exist or has been moved.'}
      </p>
      <Link to="/" className="mt-6 inline-block">
        <Button>{t.nav.home}</Button>
      </Link>
    </div>
  );
};
