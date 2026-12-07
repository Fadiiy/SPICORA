import bcrypt from 'bcryptjs';
import { CouponType, InventoryMovementType, ProductStatus, RoleName } from '@prisma/client';
import { getPrisma } from './prisma.js';
import { SEED_CATEGORIES, SEED_PRODUCTS } from './seedData.js';

export async function runSeed(force = false): Promise<void> {
  const prisma = await getPrisma();

  const existingRoles = await prisma.role.count();
  if (existingRoles > 0 && !force) {
    return;
  }

  // 1. Roles & Permissions
  const permKeys = [
    'products:read',
    'products:write',
    'categories:write',
    'inventory:write',
    'orders:read',
    'orders:write',
    'customers:read',
    'coupons:write',
    'cms:write',
    'settings:write',
    'users:manage',
  ];

  for (const key of permKeys) {
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, description: `Permission for ${key}` },
    });
  }

  const allPerms = await prisma.permission.findMany();
  const permByKey = new Map(allPerms.map((p) => [p.key, p.id]));

  const roleDefs: Array<{ name: RoleName; desc: string; perms: string[] }> = [
    { name: RoleName.CUSTOMER, desc: 'Storefront customer', perms: [] },
    { name: RoleName.SUPER_ADMIN, desc: 'Full system access', perms: permKeys },
    {
      name: RoleName.ADMIN,
      desc: 'Store administrator',
      perms: permKeys.filter((k) => k !== 'users:manage'),
    },
    {
      name: RoleName.PRODUCT_MANAGER,
      desc: 'Catalog and inventory manager',
      perms: ['products:read', 'products:write', 'categories:write', 'inventory:write', 'cms:write'],
    },
    {
      name: RoleName.ORDER_MANAGER,
      desc: 'Order fulfillment and customer support',
      perms: ['orders:read', 'orders:write', 'customers:read'],
    },
  ];

  for (const rd of roleDefs) {
    const role = await prisma.role.upsert({
      where: { name: rd.name },
      update: { description: rd.desc },
      create: { name: rd.name, description: rd.desc },
    });
    for (const pk of rd.perms) {
      const pid = permByKey.get(pk);
      if (pid) {
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: pid } },
          update: {},
          create: { roleId: role.id, permissionId: pid },
        });
      }
    }
  }

  // 2. Demo Admin & Customer Users
  const superAdminRole = await prisma.role.findUnique({ where: { name: RoleName.SUPER_ADMIN } });
  const customerRole = await prisma.role.findUnique({ where: { name: RoleName.CUSTOMER } });

  if (superAdminRole) {
    const adminHash = await bcrypt.hash('Admin@123456', 10);
    await prisma.user.upsert({
      where: { email: 'admin@spicora.example' },
      update: {},
      create: {
        email: 'admin@spicora.example',
        passwordHash: adminHash,
        fullName: 'SPICORA Administrator',
        phone: '+201000000000',
        roleId: superAdminRole.id,
        emailVerified: true,
      },
    });
  }

  if (customerRole) {
    const custHash = await bcrypt.hash('Customer@123456', 10);
    await prisma.user.upsert({
      where: { email: 'customer@spicora.example' },
      update: {},
      create: {
        email: 'customer@spicora.example',
        passwordHash: custHash,
        fullName: 'Nadia Hassan (Demo)',
        phone: '+201011111111',
        roleId: customerRole.id,
        emailVerified: true,
        customerProfile: {
          create: { defaultPhone: '+201011111111' },
        },
        addresses: {
          create: {
            label: 'Home',
            fullName: 'Nadia Hassan (Demo)',
            phone: '+201011111111',
            governorate: 'Cairo',
            city: 'Maadi',
            street: '14 Road 9',
            isDefault: true,
          },
        },
      },
    });
  }

  // 3. Categories & Products
  const categoryMap = new Map<string, string>();
  for (const cat of SEED_CATEGORIES) {
    const created = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: {
        slug: cat.slug,
        imageUrl: cat.imageUrl,
        sortOrder: cat.sortOrder,
        translations: {
          create: [
            { locale: 'en', name: cat.nameEn, description: cat.descriptionEn },
            { locale: 'ar', name: cat.nameAr, description: cat.descriptionAr },
          ],
        },
      },
    });
    categoryMap.set(cat.slug, created.id);
  }

  for (const prod of SEED_PRODUCTS) {
    const categoryId = categoryMap.get(prod.categorySlug);
    if (!categoryId) continue;

    const existing = await prisma.product.findUnique({ where: { slug: prod.slug } });
    if (existing) continue;

    const createdProd = await prisma.product.create({
      data: {
        slug: prod.slug,
        skuPrefix: prod.skuPrefix,
        categoryId,
        status: ProductStatus.ACTIVE,
        isFeatured: Boolean(prod.isFeatured),
        isBestSeller: Boolean(prod.isBestSeller),
        isDemo: true,
        discountPercent: prod.discountPercent ?? 0,
        researchSource: prod.researchSource,
        researchSourceUrl: prod.researchSourceUrl,
        researchDate: new Date(),
        translations: {
          create: [
            {
              locale: 'en',
              name: prod.nameEn,
              shortDescription: prod.shortDescriptionEn,
              description: prod.descriptionEn,
              ingredients: prod.ingredientsEn,
              storageInstructions: prod.storageEn,
              metaTitle: `${prod.nameEn} | SPICORA`,
              metaDescription: prod.shortDescriptionEn,
            },
            {
              locale: 'ar',
              name: prod.nameAr,
              shortDescription: prod.shortDescriptionAr,
              description: prod.descriptionAr,
              ingredients: prod.ingredientsAr,
              storageInstructions: prod.storageAr,
              metaTitle: `${prod.nameAr} | SPICORA`,
              metaDescription: prod.shortDescriptionAr,
            },
          ],
        },
        images: {
          create: [
            {
              url: `/images/products/${prod.slug}.jpg`,
              altEn: prod.nameEn,
              altAr: prod.nameAr,
              isPrimary: true,
              sortOrder: 0,
            },
          ],
        },
        variants: {
          create: prod.variants.map((v) => ({
            sku: `${prod.skuPrefix}-${v.weightGrams}G`,
            weightGrams: v.weightGrams,
            weightLabelEn: v.weightLabelEn,
            weightLabelAr: v.weightLabelAr,
            priceEgp: v.priceEgp,
            compareAtPriceEgp: v.compareAtPriceEgp ?? null,
            referencePriceEgp: v.referencePriceEgp ?? null,
            isAvailable: true,
            inventory: {
              create: {
                quantity: v.stock,
                lowStockThreshold: 12,
                movements: {
                  create: {
                    type: InventoryMovementType.INITIAL,
                    delta: v.stock,
                    balanceAfter: v.stock,
                    reason: 'Initial demo catalog seed',
                  },
                },
              },
            },
          })),
        },
      },
    });

    if (prod.isFeatured) {
      await prisma.review.create({
        data: {
          productId: createdProd.id,
          authorName: 'Demo Culinary Reviewer',
          rating: 5,
          title: 'Demonstration Review — Aromatic & Clean',
          comment:
            'Demo review placeholder: Fresh aroma upon opening and consistent grind quality. Replace with verified customer reviews in production.',
          isApproved: true,
          isDemo: true,
        },
      });
    }
  }

  // 4. Shipping Zones & Egyptian Governorates
  const existingZones = await prisma.shippingZone.count();
  if (existingZones === 0) {
    const greaterCairo = await prisma.shippingZone.create({
      data: { nameEn: 'Greater Cairo', nameAr: 'القاهرة الكبرى' },
    });
    const deltaAlex = await prisma.shippingZone.create({
      data: { nameEn: 'Alexandria & Delta', nameAr: 'الإسكندرية والدلتا' },
    });
    const upperCanal = await prisma.shippingZone.create({
      data: { nameEn: 'Canal, Red Sea & Upper Egypt', nameAr: 'القناة والبحر الأحمر والصعيد' },
    });

    const rates = [
      { zoneId: greaterCairo.id, governorate: 'Cairo', governorateAr: 'القاهرة', feeEgp: 45, threshold: 750, min: 1, max: 2 },
      { zoneId: greaterCairo.id, governorate: 'Giza', governorateAr: 'الجيزة', feeEgp: 45, threshold: 750, min: 1, max: 2 },
      { zoneId: greaterCairo.id, governorate: 'Qalyubia', governorateAr: 'القليوبية', feeEgp: 55, threshold: 850, min: 2, max: 3 },
      { zoneId: deltaAlex.id, governorate: 'Alexandria', governorateAr: 'الإسكندرية', feeEgp: 60, threshold: 900, min: 2, max: 3 },
      { zoneId: deltaAlex.id, governorate: 'Dakahlia', governorateAr: 'الدقهلية', feeEgp: 65, threshold: 1000, min: 2, max: 4 },
      { zoneId: deltaAlex.id, governorate: 'Sharqia', governorateAr: 'الشرقية', feeEgp: 65, threshold: 1000, min: 2, max: 4 },
      { zoneId: deltaAlex.id, governorate: 'Gharbia', governorateAr: 'الغربية', feeEgp: 65, threshold: 1000, min: 2, max: 4 },
      { zoneId: deltaAlex.id, governorate: 'Monufia', governorateAr: 'المنوفية', feeEgp: 65, threshold: 1000, min: 2, max: 4 },
      { zoneId: upperCanal.id, governorate: 'Port Said', governorateAr: 'بورسعيد', feeEgp: 70, threshold: 1000, min: 2, max: 4 },
      { zoneId: upperCanal.id, governorate: 'Ismailia', governorateAr: 'الإسماعيلية', feeEgp: 70, threshold: 1000, min: 2, max: 4 },
      { zoneId: upperCanal.id, governorate: 'Suez', governorateAr: 'السويس', feeEgp: 70, threshold: 1000, min: 2, max: 4 },
      { zoneId: upperCanal.id, governorate: 'Red Sea', governorateAr: 'البحر الأحمر', feeEgp: 90, threshold: 1200, min: 3, max: 5 },
      { zoneId: upperCanal.id, governorate: 'Luxor', governorateAr: 'الأقصر', feeEgp: 85, threshold: 1200, min: 3, max: 5 },
      { zoneId: upperCanal.id, governorate: 'Aswan', governorateAr: 'أسوان', feeEgp: 90, threshold: 1200, min: 3, max: 5 },
    ];

    for (const r of rates) {
      await prisma.shippingRate.create({
        data: {
          zoneId: r.zoneId,
          governorate: r.governorate,
          governorateAr: r.governorateAr,
          feeEgp: r.feeEgp,
          freeShippingThreshold: r.threshold,
          estimatedDaysMin: r.min,
          estimatedDaysMax: r.max,
        },
      });
    }
  }

  // 5. Coupons
  await prisma.coupon.upsert({
    where: { code: 'SPICORA10' },
    update: {},
    create: {
      code: 'SPICORA10',
      type: CouponType.PERCENTAGE,
      value: 10,
      minOrderEgp: 200,
      maxDiscountEgp: 150,
      isActive: true,
    },
  });
  await prisma.coupon.upsert({
    where: { code: 'WELCOME50' },
    update: {},
    create: {
      code: 'WELCOME50',
      type: CouponType.FIXED,
      value: 50,
      minOrderEgp: 400,
      isActive: true,
    },
  });

  // 6. Banners
  if ((await prisma.banner.count()) === 0) {
    await prisma.banner.createMany({
      data: [
        {
          placement: 'ANNOUNCEMENT',
          titleEn: 'Free shipping in Greater Cairo on orders over 750 EGP — Use code SPICORA10 for 10% off (Demo)',
          titleAr: 'شحن مجاني للقاهرة الكبرى للطلبات فوق ٧٥٠ ج.م — استخدم كود SPICORA10 لخصم ١٠٪ (تجريبي)',
          ctaUrl: '/shop',
          sortOrder: 1,
        },
        {
          placement: 'HERO',
          titleEn: 'Discover the True Essence of Flavor.',
          titleAr: 'اكتشف المعنى الحقيقي للمذاق الأصيل.',
          subtitleEn: 'Carefully selected spices, crafted with expertise and packaged with care.',
          subtitleAr: 'توابل مختارة بعناية، بجودة مميزة وخبرة في التصنيع والتعبئة.',
          ctaTextEn: 'Shop Now',
          ctaTextAr: 'تسوق الآن',
          ctaUrl: '/shop',
          sortOrder: 1,
        },
      ],
    });
  }

  // 7. CMS Pages
  const pages = [
    {
      slug: 'about',
      titleEn: 'About SPICORA',
      titleAr: 'عن سبيكورا',
      contentEn:
        'SPICORA is a spices and herbs manufacturing and packaging brand dedicated to clean raw-material selection, controlled grinding, and protective retail packaging for Egyptian households and culinary professionals.',
      contentAr:
        'سبيكورا هي علامة متخصصة في تصنيع وتعبئة التوابل والأعشاب الطبيعية، تركز على انتقاء الخامات النظيفة والطحن المضبوط والتغليف المحكم للمطبخ المصري والمحترفين.',
    },
    {
      slug: 'story',
      titleEn: 'Our Story',
      titleAr: 'قصتنا',
      contentEn:
        'Born from a passion for authentic Egyptian and Mediterranean flavors, SPICORA bridges traditional spice craftsmanship with modern hygienic processing and transparent packaging.',
      contentAr:
        'انطلقت سبيكورا من شغفنا بالنكهات المصرية والشرقية الأصيلة، لتجمع بين خبرة العطارة التقليدية ومعايير التصنيع والتعبئة الحديثة.',
    },
    {
      slug: 'manufacturing',
      titleEn: 'Manufacturing Process',
      titleAr: 'عملية التصنيع',
      contentEn:
        'Our proposed workflow covers: 1) Raw material inspection, 2) Multi-stage cleaning & sieving, 3) Low-heat controlled grinding to protect essential oils, 4) Precision blending, and 5) Sealed food-grade packaging.',
      contentAr:
        'تشمل مراحل التصنيع المقترحة: ١) فحص الخامات، ٢) التنقية والغربلة متعددة المراحل، ٣) الطحن البارد للحفاظ على الزيوت العطرية، ٤) الخلط الدقيق، ٥) التعبئة المحكمة.',
    },
    {
      slug: 'quality',
      titleEn: 'Quality Assurance',
      titleAr: 'ضمان الجودة',
      contentEn:
        'Every batch is planned around moisture control, foreign-matter screening, and sealed barrier packaging. Official laboratory and regulatory certifications will be published here once issued by the manufacturer.',
      contentAr:
        'تعتمد خطة الجودة على ضبط الرطوبة والفحص الدقيق للخامات والتغليف المحكم. سيتم نشر الشهادات والتراخيص الرسمية فور اعتمادها من المصنع.',
    },
    {
      slug: 'ingredients',
      titleEn: 'Our Ingredients',
      titleAr: 'مكوناتنا',
      contentEn:
        'We prioritize whole-seed and pure-root sourcing with zero artificial dyes or unnecessary fillers.',
      contentAr:
        'نركز على استخدام التوابل والأعشاب النقية دون أي ألوان صناعية أو إضافات غير ضرورية.',
    },
    {
      slug: 'privacy-policy',
      titleEn: 'Privacy Policy',
      titleAr: 'سياسة الخصوصية',
      contentEn:
        'We collect only the customer contact and delivery information required to process orders and improve your shopping experience. Payment card details are never stored on SPICORA servers.',
      contentAr:
        'نجمع فقط بيانات التواصل والتوصيل اللازمة لتنفيذ طلباتكم، ولا يتم تخزين بيانات البطاقات البنكية على خوادمنا مطلقاً.',
    },
    {
      slug: 'terms',
      titleEn: 'Terms & Conditions',
      titleAr: 'الشروط والأحكام',
      contentEn:
        'All prices are displayed in Egyptian Pounds (EGP). Demo catalog items and reference prices are subject to official confirmation prior to commercial launch.',
      contentAr:
        'جميع الأسعار معروضة بالجنيه المصري. البيانات الحالية تجريبية وقابلة للتحديث عند الإطلاق التجاري الرسمي.',
    },
    {
      slug: 'shipping-returns',
      titleEn: 'Shipping & Returns',
      titleAr: 'الشحن والاسترجاع',
      contentEn:
        'Orders across Egypt are delivered within 1–5 business days depending on governorate. Unopened, sealed packages may be returned within 14 days in accordance with Egyptian consumer protection guidelines.',
      contentAr:
        'يتم التوصيل لجميع المحافظات خلال ١ إلى ٥ أيام عمل. يمكن استرجاع العبوات المغلقة غير المفتوحة خلال ١٤ يوماً.',
    },
  ];

  for (const p of pages) {
    await prisma.page.upsert({
      where: { slug: p.slug },
      update: {},
      create: p,
    });
  }

  // 8. FAQs
  if ((await prisma.fAQ.count()) === 0) {
    await prisma.fAQ.createMany({
      data: [
        {
          category: 'Orders',
          questionEn: 'How long does delivery take across Egypt?',
          questionAr: 'كم يستغرق التوصيل داخل مصر؟',
          answerEn: 'Greater Cairo orders arrive in 1–2 business days; Alexandria & Delta in 2–4 days; Upper Egypt & Red Sea in 3–5 days.',
          answerAr: 'القاهرة الكبرى خلال ١-٢ يوم عمل، الإسكندرية والدلتا ٢-٤ أيام، الصعيد والبحر الأحمر ٣-٥ أيام.',
          sortOrder: 1,
        },
        {
          category: 'Payment',
          questionEn: 'What payment methods are supported?',
          questionAr: 'ما هي طرق الدفع المتاحة؟',
          answerEn: 'Cash on Delivery (COD) is active. Online card/wallet payments via Paymob Egypt are integrated and pending live merchant credentials.',
          answerAr: 'الدفع عند الاستلام متاح حالياً، والدفع الإلكتروني عبر Paymob مدمج وجاهز للتفعيل فور ربط بيانات التاجر.',
          sortOrder: 2,
        },
        {
          category: 'Products',
          questionEn: 'Are the current catalog prices final?',
          questionAr: 'هل أسعار الكتالوج الحالية نهائية؟',
          answerEn: 'Current items are marked DEMO based on Egyptian retail market research and can be updated anytime from the Admin Dashboard.',
          answerAr: 'المنتجات الحالية معروضة كبيانات تجريبية بناءً على أبحاث السوق المصري ويمكن تعديلها من لوحة التحكم.',
          sortOrder: 3,
        },
        {
          category: 'Packaging',
          questionEn: 'How should I store SPICORA spices?',
          questionAr: 'كيف أحفظ توابل سبيكورا؟',
          answerEn: 'Keep pouches or jars tightly sealed in a cool, dry cabinet away from steam and direct sunlight.',
          answerAr: 'احفظ العبوات مغلقة بإحكام في مكان بارد وجاف بعيداً عن البخار وأشعة الشمس.',
          sortOrder: 4,
        },
      ],
    });
  }

  // 9. Recipes (Extra Modular Feature)
  if ((await prisma.recipe.count()) === 0) {
    await prisma.recipe.createMany({
      data: [
        {
          slug: 'egyptian-spiced-kofta',
          titleEn: 'Classic Egyptian Grilled Kofta',
          titleAr: 'كفتة مشوية على الطريقة المصرية',
          descriptionEn: 'Juicy charcoal-style kofta seasoned with SPICORA Seven Spices and freshly ground black pepper.',
          descriptionAr: 'كفتة مشوية غنية بالنكهة متبلة بالسبع بهارات والفلفل الأسود المطحون.',
          ingredientsEn: '500g minced beef, 1 grated onion, 1 tsp Seven Spices, 1/2 tsp Ground Black Pepper, salt.',
          ingredientsAr: '٥٠٠ جم لحم مفروم، بصلة مبشورة، ملعقة صغيرة سبع بهارات، نصف ملعقة فلفل أسود، ملح.',
          stepsEn: '1. Squeeze onion juice.\n2. Mix meat with spices and rest 30 mins.\n3. Skewer and grill until charred.',
          stepsAr: '١. صفي البصل جيداً.\n٢. اخلطي اللحم بالتوابل واتركيه ٣٠ دقيقة.\n٣. شكليه على الأسياخ واشويه.',
          prepTimeMinutes: 35,
          category: 'Grills',
          imageUrl: '/images/cat-spice-blends.jpg',
          relatedSkus: ['SPC-7SP', 'SPC-GBP'],
        },
        {
          slug: 'golden-turmeric-basmati-rice',
          titleEn: 'Golden Cardamom & Turmeric Rice',
          titleAr: 'أرز بسمتي ذهبي بالكركم والحبهان',
          descriptionEn: 'Fragrant yellow rice infused with whole green cardamom pods, cinnamon stick, and turmeric.',
          descriptionAr: 'أرز بسمتي ذهبي عطر بحبوب الحبهان وعيدان القرفة والكركم.',
          ingredientsEn: '2 cups basmati rice, 1 tsp Ground Turmeric, 4 Green Cardamom pods, 1 Cinnamon Stick, 1 Bay Leaf.',
          ingredientsAr: '٢ كوب أرز بسمتي، ملعقة كركم، ٤ حبات حبهان، عود قرفة، ورق لورا.',
          stepsEn: '1. Toast whole spices in ghee.\n2. Stir in turmeric and rice.\n3. Simmer with hot broth for 18 mins.',
          stepsAr: '١. شوحي التوابل الحصى في السمن.\n٢. أضيفي الكركم والأرز.\n٣. غطيه بالمرق الساخن ١٨ دقيقة.',
          prepTimeMinutes: 25,
          category: 'Sides',
          imageUrl: '/images/cat-ground-spices.jpg',
          relatedSkus: ['SPC-TUR', 'SPC-CRD', 'SPC-CNS'],
        },
      ],
    });
  }

  // 10. Website Settings (Configurable Placeholders — never fabricated)
  const defaultSettings = [
    { key: 'brand_name', value: 'SPICORA', group: 'brand', isPublic: true },
    { key: 'official_business_name', value: '[OFFICIAL_COMPANY_LEGAL_NAME_PLACEHOLDER]', group: 'brand', isPublic: true },
    { key: 'tagline_en', value: 'The Art of Pure Flavors.', group: 'brand', isPublic: true },
    { key: 'tagline_ar', value: 'فن النكهة الأصيلة.', group: 'brand', isPublic: true },
    { key: 'business_description_en', value: 'Egyptian spices and herbs manufacturing, blending, and packaging brand.', group: 'brand', isPublic: true },
    { key: 'business_description_ar', value: 'علامة مصرية متخصصة في تصنيع وخلط وتعبئة التوابل والأعشاب الطبيعية.', group: 'brand', isPublic: true },
    { key: 'currency', value: 'EGP', group: 'brand', isPublic: true },
    { key: 'contact_phone', value: '01285233725', group: 'contact', isPublic: true },
    { key: 'contact_whatsapp', value: '+201285233725', group: 'contact', isPublic: true },
    { key: 'contact_email', value: '[contact@spicora-placeholder.example]', group: 'contact', isPublic: true },
    { key: 'company_address_en', value: '[Cairo, Egypt — Address Placeholder]', group: 'contact', isPublic: true },
    { key: 'company_address_ar', value: '[القاهرة، مصر — عنوان تجريبي قابل للتعديل]', group: 'contact', isPublic: true },
    { key: 'customer_service_hours_en', value: 'Sat–Thu: 9:00 AM – 6:00 PM EET (Placeholder)', group: 'contact', isPublic: true },
    { key: 'customer_service_hours_ar', value: 'السبت – الخميس: ٩ صباحاً – ٦ مساءً (قابل للتعديل)', group: 'contact', isPublic: true },
    { key: 'social_instagram', value: '', group: 'social', isPublic: true },
    { key: 'social_facebook', value: '', group: 'social', isPublic: true },
    { key: 'social_tiktok', value: '', group: 'social', isPublic: true },
    { key: 'ga4_measurement_id', value: '', group: 'analytics', isPublic: true },
    { key: 'meta_pixel_id', value: '', group: 'analytics', isPublic: true },
  ];

  for (const s of defaultSettings) {
    await prisma.websiteSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }
}

export async function seedDatabaseIfEmpty(): Promise<void> {
  await runSeed(false);
  const prisma = await getPrisma();
  // Ensure existing seeded SVG paths are upgraded to real JPG photography
  await prisma.$executeRawUnsafe(`UPDATE "Category" SET "imageUrl" = REPLACE("imageUrl", '.svg', '.jpg') WHERE "imageUrl" LIKE '%.svg'`);
  await prisma.$executeRawUnsafe(`UPDATE "Recipe" SET "imageUrl" = REPLACE("imageUrl", '.svg', '.jpg') WHERE "imageUrl" LIKE '%.svg'`);
  // Point every seeded product's primary image to its dedicated per-product photo
  await prisma.$executeRawUnsafe(`
    UPDATE "ProductImage" pi
    SET "url" = '/images/products/' || p."slug" || '.jpg'
    FROM "Product" p
    WHERE pi."productId" = p."id"
      AND pi."isPrimary" = true
      AND (pi."url" LIKE '/images/cat-%' OR pi."url" LIKE '%.svg')
  `);
}
