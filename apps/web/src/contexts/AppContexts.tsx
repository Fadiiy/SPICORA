import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Locale, TRANSLATIONS } from '../i18n/translations';
import { apiRequest, getGuestToken, setAccessToken } from '../lib/api';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

// --- Theme Context (Light / Dark Night Mode) ---
export type ThemeMode = 'light' | 'dark';

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem('spicora_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.setAttribute('data-theme', theme);
    localStorage.setItem('spicora_theme', theme);
  }, [theme]);

  const setTheme = (mode: ThemeMode) => setThemeState(mode);
  const toggleTheme = () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

// --- Language Context ---
interface LanguageContextValue {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  t: (typeof TRANSLATIONS)['en'];
  setLocale: (l: Locale) => void;
  toggleLocale: () => void;
  formatPrice: (egp: number) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = localStorage.getItem('spicora_locale');
    return saved === 'en' ? 'en' : 'ar';
  });

  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    localStorage.setItem('spicora_locale', locale);
  }, [locale, dir]);

  const setLocale = (l: Locale) => setLocaleState(l);
  const toggleLocale = () => setLocaleState((prev) => (prev === 'en' ? 'ar' : 'en'));

  const formatPrice = useCallback(
    (egp: number) => {
      const formatted = new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en-EG', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(egp);
      return locale === 'ar' ? `${formatted} ج.م` : `${formatted} EGP`;
    },
    [locale]
  );

  return (
    <LanguageContext.Provider
      value={{
        locale,
        dir,
        t: TRANSLATIONS[locale] as (typeof TRANSLATIONS)['en'],
        setLocale,
        toggleLocale,
        formatPrice,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}

// --- Toast Context ---
interface ToastItem {
  id: string;
  type: 'success' | 'error';
  message: string;
}

const ToastContext = createContext<{ notify: (message: string, type?: 'success' | 'error') => void } | null>(null);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div className="fixed bottom-5 end-5 z-50 flex flex-col gap-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg animate-fade-in ${
              t.type === 'success'
                ? 'border-emerald-200 bg-[#183B2B] text-[#F8F5EE]'
                : 'border-red-300 bg-red-800 text-white'
            }`}
          >
            {t.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C99A36]" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span className="flex-1">{t.message}</span>
            <button onClick={() => setToasts((p) => p.filter((x) => x.id !== t.id))} className="opacity-70 hover:opacity-100">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

// --- Auth Context ---
export interface UserSession {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: string;
  preferredLocale: string;
}

interface AuthContextValue {
  user: UserSession | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<UserSession>;
  register: (data: { fullName: string; email: string; password: string; phone?: string }) => Promise<UserSession>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    try {
      const { data } = await apiRequest<UserSession>('/auth/me');
      setUser(data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const syncGuestCart = async () => {
    try {
      await apiRequest('/cart/sync', {
        method: 'POST',
        body: JSON.stringify({ guestToken: getGuestToken() }),
      });
    } catch {
      // ignore if empty
    }
  };

  const login = async (email: string, password: string) => {
    const { data } = await apiRequest<{ user: UserSession; accessToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAccessToken(data.accessToken);
    setUser(data.user);
    await syncGuestCart();
    return data.user;
  };

  const register = async (payload: { fullName: string; email: string; password: string; phone?: string }) => {
    const { data } = await apiRequest<{ user: UserSession; accessToken: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAccessToken(data.accessToken);
    setUser(data.user);
    await syncGuestCart();
    return data.user;
  };

  const logout = async () => {
    await apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
    setAccessToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

// --- Cart & Wishlist Context ---
export interface CartData {
  id: string | null;
  items: Array<{
    variantId: string;
    productId: string;
    slug: string;
    sku: string;
    nameEn: string;
    nameAr: string;
    weightLabelEn: string;
    weightLabelAr: string;
    imageUrl: string | null;
    quantity: number;
    unitPriceEgp: number;
    discountPercent: number;
    effectiveUnitPriceEgp: number;
    lineTotalEgp: number;
    availableStock: number;
    availableVariants?: Array<{
      id: string;
      weightLabelEn: string;
      weightLabelAr: string;
      priceEgp: number;
    }>;
  }>;
  subtotalEgp: number;
  discountEgp: number;
  shippingFeeEgp: number;
  totalEgp: number;
  couponCode: string | null;
}

interface CartContextValue {
  cart: CartData;
  wishlistIds: string[];
  refreshCart: () => Promise<void>;
  addToCart: (variantId: string, quantity?: number) => Promise<void>;
  updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  switchVariant: (variantId: string, newVariantId: string) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  applyCoupon: (code: string | null) => Promise<void>;
  toggleWishlist: (productId: string) => Promise<void>;
  refreshWishlist: () => Promise<void>;
}

const EMPTY_CART: CartData = {
  id: null,
  items: [],
  subtotalEgp: 0,
  discountEgp: 0,
  shippingFeeEgp: 0,
  totalEgp: 0,
  couponCode: null,
};

const CartContext = createContext<CartContextValue | null>(null);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartData>(EMPTY_CART);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const { user } = useAuth();

  const refreshCart = useCallback(async () => {
    try {
      const { data } = await apiRequest<CartData>('/cart');
      setCart(data);
    } catch {
      setCart(EMPTY_CART);
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    try {
      const { data } = await apiRequest<Array<{ productId: string }>>('/wishlist');
      setWishlistIds(data.map((i) => i.productId));
    } catch {
      setWishlistIds([]);
    }
  }, []);

  useEffect(() => {
    refreshCart();
    refreshWishlist();
  }, [user, refreshCart, refreshWishlist]);

  const addToCart = async (variantId: string, quantity = 1) => {
    const { data } = await apiRequest<CartData>('/cart/items', {
      method: 'POST',
      body: JSON.stringify({ variantId, quantity }),
    });
    setCart(data);
  };

  const updateQuantity = async (variantId: string, quantity: number) => {
    const { data } = await apiRequest<CartData>(`/cart/items/${variantId}`, {
      method: 'PATCH',
      body: JSON.stringify({ quantity }),
    });
    setCart(data);
    await refreshCart();
  };

  const switchVariant = async (variantId: string, newVariantId: string) => {
    const { data } = await apiRequest<CartData>(`/cart/items/${variantId}`, {
      method: 'PATCH',
      body: JSON.stringify({ newVariantId }),
    });
    setCart(data);
    await refreshCart();
  };

  const removeItem = async (variantId: string) => {
    const { data } = await apiRequest<CartData>(`/cart/items/${variantId}`, {
      method: 'DELETE',
    });
    setCart(data);
  };

  const applyCoupon = async (couponCode: string | null) => {
    const { data } = await apiRequest<CartData>('/cart/apply-coupon', {
      method: 'POST',
      body: JSON.stringify({ couponCode }),
    });
    setCart(data);
  };

  const toggleWishlist = async (productId: string) => {
    if (wishlistIds.includes(productId)) {
      await apiRequest(`/wishlist/items/${productId}`, { method: 'DELETE' });
      setWishlistIds((prev) => prev.filter((id) => id !== productId));
    } else {
      await apiRequest('/wishlist/items', {
        method: 'POST',
        body: JSON.stringify({ productId }),
      });
      setWishlistIds((prev) => [...prev, productId]);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlistIds,
        refreshCart,
        addToCart,
        updateQuantity,
        switchVariant,
        removeItem,
        applyCoupon,
        toggleWishlist,
        refreshWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
