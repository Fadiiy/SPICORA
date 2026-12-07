import React, { useEffect } from 'react';
import { useLanguage } from '../../contexts/AppContexts';

interface SEOHeadProps {
  title: string;
  description?: string;
  canonicalPath?: string;
  structuredData?: Record<string, unknown>;
  breadcrumbs?: Array<{ name: string; path: string }>;
}

export const SEOHead: React.FC<SEOHeadProps> = ({
  title,
  description,
  canonicalPath,
  structuredData,
  breadcrumbs,
}) => {
  const { locale } = useLanguage();

  useEffect(() => {
    document.title = `${title} | SPICORA`;

    const setMeta = (selector: string, attr: string, value: string) => {
      let el = document.querySelector(selector);
      if (!el) {
        el = document.createElement('meta');
        if (selector.includes('property=')) {
          el.setAttribute('property', selector.match(/property="([^"]+)"/)?.[1] || '');
        } else {
          el.setAttribute('name', selector.match(/name="([^"]+)"/)?.[1] || '');
        }
        document.head.appendChild(el);
      }
      el.setAttribute(attr, value);
    };

    const desc =
      description ||
      (locale === 'ar'
        ? 'سبيكورا — توابل وأعشاب طبيعية مختارة بعناية، بجودة مميزة وخبرة في التصنيع والتعبئة.'
        : 'SPICORA — Carefully selected spices and herbs, crafted with expertise and packaged with care.');

    setMeta('meta[name="description"]', 'content', desc);
    setMeta('meta[property="og:title"]', 'content', `${title} | SPICORA`);
    setMeta('meta[property="og:description"]', 'content', desc);
    setMeta('meta[property="og:type"]', 'content', 'website');
    setMeta('meta[name="twitter:card"]', 'content', 'summary_large_image');

    if (canonicalPath) {
      let link = document.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        document.head.appendChild(link);
      }
      link.setAttribute('href', `${window.location.origin}${canonicalPath}`);

      for (const altLang of ['en', 'ar']) {
        let alt = document.querySelector(`link[rel="alternate"][hreflang="${altLang}"]`);
        if (!alt) {
          alt = document.createElement('link');
          alt.setAttribute('rel', 'alternate');
          alt.setAttribute('hreflang', altLang);
          document.head.appendChild(alt);
        }
        alt.setAttribute('href', `${window.location.origin}${canonicalPath}?lang=${altLang}`);
      }
    }

    const scriptId = 'spicora-jsonld';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    const schemas: Record<string, unknown>[] = [];
    if (structuredData) schemas.push(structuredData);
    if (breadcrumbs && breadcrumbs.length > 0) {
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbs.map((b, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          name: b.name,
          item: `${window.location.origin}${b.path}`,
        })),
      });
    }

    if (schemas.length > 0) {
      if (!script) {
        script = document.createElement('script');
        script.id = scriptId;
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify(schemas.length === 1 ? schemas[0] : schemas);
    } else if (script) {
      script.remove();
    }
  }, [title, description, canonicalPath, structuredData, breadcrumbs, locale]);

  return null;
};
