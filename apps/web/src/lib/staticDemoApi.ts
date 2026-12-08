import rawCatalog from './staticCatalog.json';

export function resolveAssetUrl(path: string | null | undefined): string {
  if (!path) return `${import.meta.env.BASE_URL}images/cat-whole-spices.jpg`;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const clean = path.startsWith('/') ? path.slice(1) : path;
  return `${import.meta.env.BASE_URL}${clean}`;
}

const CATEGORIES = rawCatalog.categories.map((c, idx) => ({
  id: `cat-${idx + 1}`,
  slug: c.slug,
  imageUrl: resolveAssetUrl(c.imageUrl),
  sortOrder: c.sortOrder,
  nameEn: c.nameEn,
  nameAr: c.nameAr,
  descriptionEn: c.descriptionEn,
  descriptionAr: c.descriptionAr,
  productCount: rawCatalog.products.filter((p) => p.categorySlug === c.slug).length,
}));

const PRODUCTS = rawCatalog.products.map((p, pIdx) => {
  const cat = CATEGORIES.find((c) => c.slug === p.categorySlug) ?? CATEGORIES[0];
  return {
    id: `prod-${pIdx + 1}`,
    slug: p.slug,
    skuPrefix: p.skuPrefix,
    categoryId: cat.id,
    category: { id: cat.id, slug: cat.slug, nameEn: cat.nameEn, nameAr: cat.nameAr },
    status: 'ACTIVE',
    isFeatured: Boolean((p as any).isFeatured),
    isBestSeller: Boolean((p as any).isBestSeller),
    isDemo: true,
    discountPercent: Number((p as any).discountPercent ?? 0),
    originCountry: null,
    researchSource: p.researchSource,
    researchSourceUrl: p.researchSourceUrl,
    nameEn: p.nameEn,
    nameAr: p.nameAr,
    shortDescriptionEn: p.shortDescriptionEn,
    shortDescriptionAr: p.shortDescriptionAr,
    descriptionEn: p.descriptionEn,
    descriptionAr: p.descriptionAr,
    ingredientsEn: p.ingredientsEn,
    ingredientsAr: p.ingredientsAr,
    storageInstructionsEn: p.storageEn,
    storageInstructionsAr: p.storageAr,
    metaTitleEn: `${p.nameEn} | SPICORA`,
    metaTitleAr: `${p.nameAr} | SPICORA`,
    metaDescriptionEn: p.shortDescriptionEn,
    metaDescriptionAr: p.shortDescriptionAr,
    images: [
      {
        id: `img-${pIdx + 1}`,
        url: resolveAssetUrl(`/images/products/${p.slug}.jpg`),
        altEn: p.nameEn,
        altAr: p.nameAr,
        isPrimary: true,
      },
    ],
    variants: p.variants.map((v, vIdx) => ({
      id: `var-${pIdx + 1}-${vIdx + 1}`,
      sku: `${p.skuPrefix}-${v.weightGrams}G`,
      weightGrams: v.weightGrams,
      weightLabelEn: v.weightLabelEn,
      weightLabelAr: v.weightLabelAr,
      priceEgp: v.priceEgp,
      compareAtPriceEgp: (v as any).compareAtPriceEgp ?? null,
      referencePriceEgp: (v as any).referencePriceEgp ?? null,
      isAvailable: v.stock > 0,
      stockQuantity: v.stock,
    })),
    rating: (p as any).isFeatured ? 5 : 4.8,
    reviewCount: (p as any).isFeatured ? 1 : 0,
    reviews: [],
    createdAt: new Date().toISOString(),
  };
});

const SHIPPING_ZONES = [
  { id: 'z1', governorate: 'Cairo', governorateAr: 'القاهرة', feeEgp: 45, freeShippingThreshold: 750, estimatedDaysMin: 1, estimatedDaysMax: 2 },
  { id: 'z2', governorate: 'Giza', governorateAr: 'الجيزة', feeEgp: 45, freeShippingThreshold: 750, estimatedDaysMin: 1, estimatedDaysMax: 2 },
  { id: 'z3', governorate: 'Alexandria', governorateAr: 'الإسكندرية', feeEgp: 60, freeShippingThreshold: 900, estimatedDaysMin: 2, estimatedDaysMax: 3 },
  { id: 'z4', governorate: 'Dakahlia', governorateAr: 'الدقهلية', feeEgp: 65, freeShippingThreshold: 1000, estimatedDaysMin: 2, estimatedDaysMax: 4 },
  { id: 'z5', governorate: 'Sharqia', governorateAr: 'الشرقية', feeEgp: 65, freeShippingThreshold: 1000, estimatedDaysMin: 2, estimatedDaysMax: 4 },
  { id: 'z6', governorate: 'Luxor', governorateAr: 'الأقصر', feeEgp: 85, freeShippingThreshold: 1200, estimatedDaysMin: 3, estimatedDaysMax: 5 },
  { id: 'z7', governorate: 'Aswan', governorateAr: 'أسوان', feeEgp: 90, freeShippingThreshold: 1200, estimatedDaysMin: 3, estimatedDaysMax: 5 },
];

const CART_KEY = 'spicora_static_cart';
const WISHLIST_KEY = 'spicora_static_wishlist';
const ORDERS_KEY = 'spicora_static_orders';
const USERS_KEY = 'spicora_static_users';
const SESSION_KEY = 'spicora_static_session';
const ADDRESSES_KEY = 'spicora_static_addresses';

interface StaticUser {
  id: string;
  email: string;
  password: string;
  fullName: string;
  phone: string | null;
  role: string;
  preferredLocale: string;
  isActive: boolean;
  createdAt: string;
}

function getDefaultUsers(): StaticUser[] {
  return [
    {
      id: 'usr-admin-1',
      email: 'admin@spicora.example',
      password: 'Admin@123456',
      fullName: 'SPICORA Administrator',
      phone: '01285233725',
      role: 'SUPER_ADMIN',
      preferredLocale: 'ar',
      isActive: true,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'usr-cust-1',
      email: 'customer@spicora.example',
      password: 'Customer@123456',
      fullName: 'Nadia Hassan',
      phone: '+201011111111',
      role: 'CUSTOMER',
      preferredLocale: 'ar',
      isActive: true,
      createdAt: new Date().toISOString(),
    },
  ];
}

function loadUsers(): StaticUser[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      const defaults = getDefaultUsers();
      localStorage.setItem(USERS_KEY, JSON.stringify(defaults));
      return defaults;
    }
    return JSON.parse(raw);
  } catch {
    return getDefaultUsers();
  }
}

function saveUsers(users: StaticUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getCurrentUser(): StaticUser | null {
  const uid = localStorage.getItem(SESSION_KEY);
  if (!uid) return null;
  return loadUsers().find((u) => u.id === uid) ?? null;
}

function sanitizeUser(u: StaticUser) {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    phone: u.phone,
    role: u.role,
    preferredLocale: u.preferredLocale,
    permissions: u.role === 'SUPER_ADMIN' ? ['products:write', 'orders:write', 'settings:write', 'users:manage'] : [],
  };
}

interface StoredCart {
  items: Array<{ variantId: string; quantity: number }>;
  couponCode: string | null;
}

function loadCart(): StoredCart {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || '{"items":[],"couponCode":null}');
  } catch {
    return { items: [], couponCode: null };
  }
}

function saveCart(c: StoredCart) {
  localStorage.setItem(CART_KEY, JSON.stringify(c));
}

function buildCartResponse(c: StoredCart) {
  const items = c.items
    .map((ci) => {
      const prod = PRODUCTS.find((p) => p.variants.some((v) => v.id === ci.variantId));
      const variant = prod?.variants.find((v) => v.id === ci.variantId);
      if (!prod || !variant) return null;
      const eff = Math.round(variant.priceEgp * (1 - prod.discountPercent / 100) * 100) / 100;
      return {
        variantId: variant.id,
        productId: prod.id,
        slug: prod.slug,
        sku: variant.sku,
        nameEn: prod.nameEn,
        nameAr: prod.nameAr,
        weightLabelEn: variant.weightLabelEn,
        weightLabelAr: variant.weightLabelAr,
        imageUrl: prod.images[0]?.url ?? null,
        quantity: ci.quantity,
        unitPriceEgp: variant.priceEgp,
        discountPercent: prod.discountPercent,
        effectiveUnitPriceEgp: eff,
        lineTotalEgp: Math.round(eff * ci.quantity * 100) / 100,
        availableStock: variant.stockQuantity,
        availableVariants: prod.variants.map((pv) => ({
          id: pv.id,
          weightLabelEn: pv.weightLabelEn,
          weightLabelAr: pv.weightLabelAr,
          priceEgp: pv.priceEgp,
        })),
      };
    })
    .filter(Boolean) as any[];

  const subtotalEgp = Math.round(items.reduce((s, i) => s + i.lineTotalEgp, 0) * 100) / 100;
  let discountEgp = 0;
  if (c.couponCode === 'SPICORA10' && subtotalEgp >= 200) {
    discountEgp = Math.min(150, Math.round(subtotalEgp * 0.1 * 100) / 100);
  } else if (c.couponCode === 'WELCOME50' && subtotalEgp >= 400) {
    discountEgp = 50;
  }
  const totalEgp = Math.max(0, Math.round((subtotalEgp - discountEgp) * 100) / 100);
  return { id: 'static-cart', items, subtotalEgp, discountEgp, shippingFeeEgp: 0, totalEgp, couponCode: discountEgp > 0 ? c.couponCode : null };
}

export async function handleStaticDemoRequest<T>(path: string, options: RequestInit = {}): Promise<{ data: T; meta?: any }> {
  const method = (options.method || 'GET').toUpperCase();
  const [pathname, queryStr] = path.split('?');
  const params = new URLSearchParams(queryStr || '');
  const body = options.body && typeof options.body === 'string' ? JSON.parse(options.body) : {};

  if (pathname === '/settings/public') {
    return {
      data: {
        brand_name: 'SPICORA',
        tagline_en: 'The Art of Pure Flavors.',
        tagline_ar: 'فن النكهة الأصيلة.',
        contact_phone: '01285233725',
        contact_whatsapp: '+201285233725',
        contact_email: '[contact@spicora-placeholder.example]',
        company_address_en: 'Cairo, Egypt',
        company_address_ar: 'القاهرة، مصر',
      } as T,
    };
  }

  if (pathname === '/banners') {
    return {
      data: [
        {
          id: 'b1',
          placement: 'ANNOUNCEMENT',
          titleEn: 'Free shipping in Greater Cairo on orders over 750 EGP — Use code SPICORA10 for 10% off',
          titleAr: 'شحن مجاني للقاهرة الكبرى للطلبات فوق ٧٥٠ ج.م — استخدم كود SPICORA10 لخصم ١٠٪',
          ctaUrl: '/shop',
        },
      ] as T,
    };
  }

  if (pathname === '/categories') return { data: CATEGORIES as T };

  if (pathname === '/products/suggestions') {
    const q = (params.get('q') || '').toLowerCase();
    const matches = PRODUCTS.filter(
      (p) => p.nameEn.toLowerCase().includes(q) || p.nameAr.includes(q) || p.skuPrefix.toLowerCase().includes(q)
    ).slice(0, 6);
    return {
      data: matches.map((p) => ({
        id: p.id,
        slug: p.slug,
        nameEn: p.nameEn,
        nameAr: p.nameAr,
        imageUrl: p.images[0]?.url,
        startingPriceEgp: p.variants[0]?.priceEgp ?? 0,
      })) as T,
    };
  }

  if (pathname === '/products') {
    let list = [...PRODUCTS];
    const search = (params.get('search') || '').trim().toLowerCase();
    const category = params.get('category') || '';
    const weight = params.get('weight') ? Number(params.get('weight')) : 0;
    const sort = params.get('sort') || 'newest';
    if (params.get('featured') === 'true') list = list.filter((p) => p.isFeatured);
    if (params.get('bestSeller') === 'true') list = list.filter((p) => p.isBestSeller);
    if (params.get('discounted') === 'true') list = list.filter((p) => p.discountPercent > 0);
    if (category) list = list.filter((p) => p.category.slug === category);
    if (weight) list = list.filter((p) => p.variants.some((v) => v.weightGrams === weight));
    if (search) {
      list = list.filter(
        (p) =>
          p.nameEn.toLowerCase().includes(search) ||
          p.nameAr.includes(search) ||
          p.skuPrefix.toLowerCase().includes(search) ||
          p.category.nameEn.toLowerCase().includes(search) ||
          p.category.nameAr.includes(search)
      );
    }
    if (sort === 'price_asc') list.sort((a, b) => a.variants[0].priceEgp - b.variants[0].priceEgp);
    if (sort === 'price_desc') list.sort((a, b) => b.variants[0].priceEgp - a.variants[0].priceEgp);
    if (sort === 'best_sellers') list.sort((a, b) => Number(b.isBestSeller) - Number(a.isBestSeller));

    const page = Math.max(1, Number(params.get('page') || '1'));
    const limit = Math.max(1, Number(params.get('limit') || '12'));
    const total = list.length;
    const paged = list.slice((page - 1) * limit, page * limit);
    return { data: paged as T, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
  }

  if (pathname.startsWith('/products/')) {
    const slug = pathname.replace('/products/', '');
    const product = PRODUCTS.find((p) => p.slug === slug);
    if (!product) throw new Error('Product not found');
    const relatedProducts = PRODUCTS.filter((p) => p.categoryId === product.categoryId && p.id !== product.id).slice(0, 4);
    return { data: { ...product, relatedProducts } as T };
  }

  // Cart
  if (pathname === '/cart') return { data: buildCartResponse(loadCart()) as T };
  if (pathname === '/cart/items' && method === 'POST') {
    const c = loadCart();
    const existing = c.items.find((i) => i.variantId === body.variantId);
    if (existing) existing.quantity += body.quantity || 1;
    else c.items.push({ variantId: body.variantId, quantity: body.quantity || 1 });
    saveCart(c);
    return { data: buildCartResponse(c) as T };
  }
  if (pathname.startsWith('/cart/items/') && method === 'PATCH') {
    const vid = pathname.replace('/cart/items/', '');
    const c = loadCart();
    const item = c.items.find((i) => i.variantId === vid);
    if (item) {
      if (body.newVariantId) item.variantId = body.newVariantId;
      if (body.quantity) item.quantity = body.quantity;
    }
    saveCart(c);
    return { data: buildCartResponse(c) as T };
  }
  if (pathname.startsWith('/cart/items/') && method === 'DELETE') {
    const vid = pathname.replace('/cart/items/', '');
    const c = loadCart();
    c.items = c.items.filter((i) => i.variantId !== vid);
    saveCart(c);
    return { data: buildCartResponse(c) as T };
  }
  if (pathname === '/cart/apply-coupon' && method === 'POST') {
    const c = loadCart();
    c.couponCode = body.couponCode ? String(body.couponCode).trim().toUpperCase() : null;
    saveCart(c);
    return { data: buildCartResponse(c) as T };
  }

  // Wishlist
  if (pathname === '/wishlist') {
    const ids: string[] = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
    const items = PRODUCTS.filter((p) => ids.includes(p.id)).map((p) => ({
      id: p.id,
      productId: p.id,
      slug: p.slug,
      nameEn: p.nameEn,
      nameAr: p.nameAr,
      imageUrl: p.images[0]?.url,
      variants: p.variants,
    }));
    return { data: items as T };
  }
  if (pathname === '/wishlist/items' && method === 'POST') {
    const ids: string[] = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
    if (!ids.includes(body.productId)) ids.push(body.productId);
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids));
    return { data: { added: true } as T };
  }
  if (pathname.startsWith('/wishlist/items/') && method === 'DELETE') {
    const pid = pathname.replace('/wishlist/items/', '');
    const ids: string[] = JSON.parse(localStorage.getItem(WISHLIST_KEY) || '[]');
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(ids.filter((x) => x !== pid)));
    return { data: { removed: true } as T };
  }

  // Shipping & Orders
  if (pathname === '/shipping/zones') return { data: SHIPPING_ZONES as T };
  if (pathname === '/shipping/calculate') {
    const rate = SHIPPING_ZONES.find((z) => z.governorate === body.governorate) ?? SHIPPING_ZONES[0];
    const feeEgp = body.subtotalEgp >= rate.freeShippingThreshold ? 0 : rate.feeEgp;
    return { data: { ...rate, feeEgp } as T };
  }
  if (pathname === '/orders' && method === 'POST') {
    const cartResp = buildCartResponse(loadCart());
    const rate = SHIPPING_ZONES.find((z) => z.governorate === body.shippingGovernorate) ?? SHIPPING_ZONES[0];
    const shippingFeeEgp = cartResp.subtotalEgp - cartResp.discountEgp >= rate.freeShippingThreshold ? 0 : rate.feeEgp;
    const orderNumber = `SPC-DEMO-${Math.floor(100000 + Math.random() * 900000)}`;
    const order = {
      orderNumber,
      status: 'PENDING_CONFIRMATION',
      paymentMethod: body.paymentMethod,
      paymentStatus: 'UNPAID',
      shippingGovernorate: body.shippingGovernorate,
      shippingCity: body.shippingCity,
      subtotalEgp: cartResp.subtotalEgp,
      discountEgp: cartResp.discountEgp,
      shippingFeeEgp,
      totalEgp: cartResp.totalEgp + shippingFeeEgp,
      items: cartResp.items.map((i: any, idx: number) => ({
        id: `oi-${idx}`,
        productNameEn: i.nameEn,
        productNameAr: i.nameAr,
        quantity: i.quantity,
        totalPriceEgp: i.lineTotalEgp,
      })),
      createdAt: new Date().toISOString(),
    };
    const prevOrders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    localStorage.setItem(ORDERS_KEY, JSON.stringify([order, ...prevOrders]));
    saveCart({ items: [], couponCode: null });
    return { data: { order, paymentSession: null } as T };
  }
  if (pathname.startsWith('/orders/track/')) {
    const num = pathname.replace('/orders/track/', '');
    const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    const found = orders.find((o: any) => o.orderNumber === num);
    if (!found) throw new Error('Order not found');
    return { data: found as T };
  }

  // CMS Pages, FAQs, Recipes, Forms
  if (pathname.startsWith('/pages/')) {
    const slug = pathname.replace('/pages/', '');
    return {
      data: {
        slug,
        titleEn: `SPICORA — ${slug.replace(/-/g, ' ').toUpperCase()}`,
        titleAr: `سبيكورا — ${slug}`,
        contentEn: 'SPICORA is a premium Egyptian spices and herbs manufacturing and packaging brand focused on purity, controlled grinding, and protective packaging.',
        contentAr: 'سبيكورا هي علامة مصرية متخصصة في تصنيع وتعبئة التوابل والأعشاب الطبيعية وفق أعلى معايير النقاء والطحن المضبوط والتغليف المحكم.',
      } as T,
    };
  }
  if (pathname === '/faqs') {
    return {
      data: [
        { id: 'f1', category: 'Orders', questionEn: 'How long does delivery take across Egypt?', questionAr: 'كم يستغرق التوصيل داخل مصر؟', answerEn: '1–5 business days across all Egyptian governorates.', answerAr: 'من ١ إلى ٥ أيام عمل لجميع محافظات مصر.' },
        { id: 'f2', category: 'Payment', questionEn: 'What payment methods are supported?', questionAr: 'ما هي طرق الدفع المتاحة؟', answerEn: 'Cash on Delivery (COD) and Paymob Egypt.', answerAr: 'الدفع عند الاستلام والدفع الإلكتروني عبر Paymob مصر.' },
      ] as T,
    };
  }
  if (pathname === '/recipes') {
    return {
      data: [
        {
          id: 'r1',
          slug: 'egyptian-spiced-kofta',
          titleEn: 'Classic Egyptian Grilled Kofta',
          titleAr: 'كفتة مشوية على الطريقة المصرية',
          descriptionEn: 'Juicy charcoal-style kofta seasoned with SPICORA Seven Spices.',
          descriptionAr: 'كفتة مشوية غنية بالنكهة متبلة بالسبع بهارات والفلفل الأسود.',
          ingredientsEn: '500g minced beef, 1 onion, 1 tsp Seven Spices, 1/2 tsp Black Pepper.',
          ingredientsAr: '٥٠٠ جم لحم مفروم، بصلة، ملعقة سبع بهارات، نصف ملعقة فلفل أسود.',
          stepsEn: 'Mix, rest 30 mins, skewer and grill.',
          stepsAr: 'اخلطي المكونات واتركيها ٣٠ دقيقة ثم اشويها.',
          prepTimeMinutes: 35,
          category: 'Grills',
          imageUrl: resolveAssetUrl('/images/cat-spice-blends.jpg'),
        },
      ] as T,
    };
  }
  if (pathname === '/newsletter' || pathname === '/contact' || pathname === '/reviews') {
    return { data: { received: true, subscribed: true } as T };
  }

  // --- Auth (Register, Login, Logout, Me, Password Reset) ---
  if (pathname === '/auth/register' && method === 'POST') {
    const users = loadUsers();
    const email = String(body.email || '').trim().toLowerCase();
    if (users.some((u) => u.email === email)) {
      throw new Error('An account with this email already exists');
    }
    const newUser: StaticUser = {
      id: `usr-${Date.now()}`,
      email,
      password: String(body.password || ''),
      fullName: String(body.fullName || 'Customer').trim(),
      phone: body.phone ? String(body.phone).trim() : null,
      role: 'CUSTOMER',
      preferredLocale: body.preferredLocale || 'ar',
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    saveUsers([...users, newUser]);
    localStorage.setItem(SESSION_KEY, newUser.id);
    return { data: { user: sanitizeUser(newUser), accessToken: `static_${newUser.id}` } as T };
  }

  if (pathname === '/auth/login' && method === 'POST') {
    const users = loadUsers();
    const email = String(body.email || '').trim().toLowerCase();
    const found = users.find((u) => u.email === email && u.password === String(body.password || ''));
    if (!found) throw new Error('Invalid email or password');
    localStorage.setItem(SESSION_KEY, found.id);
    return { data: { user: sanitizeUser(found), accessToken: `static_${found.id}` } as T };
  }

  if (pathname === '/auth/logout' && method === 'POST') {
    localStorage.removeItem(SESSION_KEY);
    return { data: { loggedOut: true } as T };
  }

  if (pathname === '/auth/me') {
    const u = getCurrentUser();
    if (!u) throw new Error('Authentication required');
    return { data: sanitizeUser(u) as T };
  }

  if (pathname === '/auth/forgot-password' || pathname === '/auth/reset-password') {
    return { data: { message: 'Password reset processed successfully.' } as T };
  }

  if (pathname === '/cart/sync' && method === 'POST') {
    return { data: buildCartResponse(loadCart()) as T };
  }

  // --- Customer Profile, Addresses & Orders ---
  if (pathname === '/users/profile') {
    const u = getCurrentUser();
    if (!u) throw new Error('Authentication required');
    if (method === 'PATCH') {
      const users = loadUsers().map((x) =>
        x.id === u.id
          ? { ...x, fullName: body.fullName ?? x.fullName, phone: body.phone !== undefined ? body.phone : x.phone }
          : x
      );
      saveUsers(users);
      const updated = users.find((x) => x.id === u.id)!;
      return { data: sanitizeUser(updated) as T };
    }
    return { data: sanitizeUser(u) as T };
  }

  if (pathname === '/users/addresses') {
    const u = getCurrentUser();
    if (!u) throw new Error('Authentication required');
    const all: any[] = JSON.parse(localStorage.getItem(ADDRESSES_KEY) || '[]');
    if (method === 'POST') {
      const created = { id: `addr-${Date.now()}`, userId: u.id, ...body };
      localStorage.setItem(ADDRESSES_KEY, JSON.stringify([created, ...all]));
      return { data: created as T };
    }
    return { data: all.filter((a) => a.userId === u.id) as T };
  }

  if (pathname.startsWith('/users/addresses/') && method === 'DELETE') {
    const id = pathname.replace('/users/addresses/', '');
    const all: any[] = JSON.parse(localStorage.getItem(ADDRESSES_KEY) || '[]');
    localStorage.setItem(ADDRESSES_KEY, JSON.stringify(all.filter((a) => a.id !== id)));
    return { data: { deleted: true } as T };
  }

  if (pathname === '/orders' && method === 'GET') {
    const orders: any[] = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    return { data: orders as T };
  }

  if (pathname.startsWith('/orders/') && !pathname.startsWith('/orders/track/') && method === 'GET') {
    const num = pathname.replace('/orders/', '');
    const orders: any[] = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    const found = orders.find((o) => o.orderNumber === num);
    if (!found) throw new Error('Order not found');
    return { data: found as T };
  }

  // --- Admin Dashboard (Static Preview Support) ---
  if (pathname.startsWith('/admin/')) {
    const orders: any[] = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]');
    const users = loadUsers();
    if (pathname === '/admin/overview') {
      const totalRevenueEgp = orders.reduce((s, o) => s + Number(o.totalEgp || 0), 0);
      return {
        data: {
          totalRevenueEgp,
          monthlyRevenueEgp: totalRevenueEgp,
          averageOrderValueEgp: orders.length ? Math.round(totalRevenueEgp / orders.length) : 0,
          totalOrders: orders.length,
          totalCustomers: users.filter((u) => u.role === 'CUSTOMER').length,
          totalProducts: PRODUCTS.length,
          pendingOrders: orders.filter((o) => o.status === 'PENDING_CONFIRMATION').length,
          lowStockCount: 0,
          lowStockItems: [],
          recentOrders: orders.slice(0, 8),
          salesSeries: orders.length ? [{ date: new Date().toISOString().slice(0, 10), revenueEgp: totalRevenueEgp, orders: orders.length }] : [],
          bestSellingProducts: [],
        } as T,
      };
    }
    if (pathname === '/admin/products') {
      return {
        data: PRODUCTS.map((p) => ({
          ...p,
          translations: [
            { locale: 'en', name: p.nameEn, description: p.descriptionEn },
            { locale: 'ar', name: p.nameAr, description: p.descriptionAr },
          ],
          category: { translations: [{ locale: 'en', name: p.category.nameEn }, { locale: 'ar', name: p.category.nameAr }] },
        })) as T,
      };
    }
    if (pathname === '/admin/categories') {
      return {
        data: CATEGORIES.map((c) => ({
          ...c,
          translations: [{ locale: 'en', name: c.nameEn }, { locale: 'ar', name: c.nameAr }],
          _count: { products: c.productCount },
        })) as T,
      };
    }
    if (pathname === '/admin/orders') return { data: orders as T };
    if (pathname.startsWith('/admin/orders/') && pathname.endsWith('/status') && method === 'PATCH') {
      const id = pathname.replace('/admin/orders/', '').replace('/status', '');
      const updated = orders.map((o) => (o.orderNumber === id || o.id === id ? { ...o, ...body } : o));
      localStorage.setItem(ORDERS_KEY, JSON.stringify(updated));
      return { data: updated.find((o) => o.orderNumber === id || o.id === id) as T };
    }
    if (pathname === '/admin/customers') {
      return {
        data: users
          .filter((u) => u.role === 'CUSTOMER')
          .map((u) => ({ ...sanitizeUser(u), isActive: u.isActive, _count: { orders: orders.length } })) as T,
      };
    }
    if (pathname === '/admin/shipping') return { data: SHIPPING_ZONES as T };
    if (pathname === '/admin/coupons') {
      return {
        data: [
          { id: 'c1', code: 'SPICORA10', type: 'PERCENTAGE', value: 10, usedCount: 0, isActive: true },
          { id: 'c2', code: 'WELCOME50', type: 'FIXED', value: 50, usedCount: 0, isActive: true },
        ] as T,
      };
    }
    if (pathname === '/admin/inventory') return { data: [] as T };
    if (pathname === '/admin/reviews') return { data: [] as T };
    if (pathname === '/admin/settings') {
      return { data: { settings: [], paymentGateway: { configured: false, missingKeys: ['PAYMOB_API_KEY'] } } as T };
    }
    if (pathname === '/admin/users') {
      return { data: { users: users.map((u) => ({ ...sanitizeUser(u), role: { name: u.role } })), roles: [] } as T };
    }
    return { data: [] as T };
  }

  throw new Error('Action not available in static preview mode');
}
