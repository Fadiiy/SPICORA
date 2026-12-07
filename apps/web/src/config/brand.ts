export const BRAND_CONFIG = {
  name: import.meta.env.VITE_BRAND_NAME || 'SPICORA',
  taglineEn: 'The Art of Pure Flavors.',
  taglineAr: 'فن النكهة الأصيلة.',
  currency: 'EGP',
  colors: {
    forest: '#183B2B',
    forestDark: '#10291F',
    cream: '#F8F5EE',
    beige: '#E9DDC8',
    saffron: '#C99A36',
    earth: '#79563C',
  },
} as const;
