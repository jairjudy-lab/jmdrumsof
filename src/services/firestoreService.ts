import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  INITIAL_BRANDS,
  INITIAL_CATEGORIES,
  STORE_INFO,
  VALIDATION_LIMITS,
} from '@/src/config/store';
import { db } from '@/src/lib/firebase';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreError';
import {
  REAL_SHOWROOM_PRODUCTS,
  STAGED_CATALOG_PRODUCTS,
  type StagedCommercialPricing,
} from '@/src/services/pendingSmartCatalogDraft';
import {
  centsToReais,
  DEFAULT_MAX_NO_INTEREST_INSTALLMENTS,
  DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS,
  DEFAULT_PRODUCT_PRICE_BRL,
  DEFAULT_PRODUCT_PRICE_CENTS,
  isProductShellPackCompatible,
  reaisToCents,
} from '@/src/utils/pricing';
import {
  DEMO_BANNERS,
  DEMO_CONTENT_POSTS,
  DEMO_PRODUCTS,
} from '@/src/services/seedData';
import type {
  AuditLog,
  Banner,
  Brand,
  Category,
  ComponentMeasurement,
  ContentPost,
  Favorite,
  FieldProvenanceEntry,
  InventoryItem,
  Order,
  Product,
  ProductImageMetadata,
  ProductVideo,
  Quote,
  RoleAssignment,
  ServiceOrder,
  StoreSettings,
  UserProfile,
} from '@/src/types/domain';

function clampStr(value: string | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

function hydrateProductCommercialDefaults(product: Product): Product {
  const showroomDefault = REAL_SHOWROOM_PRODUCTS.find((item) => item.id === product.id);
  const existingCents =
    typeof product.completePriceCents === 'number' && product.completePriceCents > 0
      ? Math.round(product.completePriceCents)
      : typeof product.completePrice === 'number' && product.completePrice > 0
        ? reaisToCents(product.completePrice)
        : typeof product.priceCents === 'number' && product.priceCents > 0
          ? Math.round(product.priceCents)
          : reaisToCents(product.price);

  const hasExplicitDbPrice = existingCents > 0;
  const needsShowroomCommercialSeed = Boolean(
    showroomDefault &&
      !showroomDefault.isProvisionalPrice &&
      (!hasExplicitDbPrice || product.isProvisionalPrice === true),
  );

  const resolvedPriceCents = needsShowroomCommercialSeed
    ? showroomDefault!.priceCents ?? DEFAULT_PRODUCT_PRICE_CENTS
    : hasExplicitDbPrice
      ? existingCents
      : DEFAULT_PRODUCT_PRICE_CENTS;
  const resolvedPriceBRL = centsToReais(resolvedPriceCents);

  const isProvisionalPrice = needsShowroomCommercialSeed
    ? false
    : typeof product.isProvisionalPrice === 'boolean'
      ? product.isProvisionalPrice
      : !hasExplicitDbPrice;

  const mergedBase: Product = needsShowroomCommercialSeed
    ? {
        ...product,
        price: showroomDefault!.price,
        priceCents: showroomDefault!.priceCents,
        completePrice: showroomDefault!.completePrice,
        completePriceCents: showroomDefault!.completePriceCents,
        showPrice: true,
        isProvisionalPrice: false,
        commercialStatus: product.commercialStatus || showroomDefault!.commercialStatus,
        paymentConditions: showroomDefault!.paymentConditions,
        whatsappCompleteMessage:
          product.whatsappCompleteMessage || showroomDefault!.whatsappCompleteMessage,
        whatsappShellPackMessage:
          product.whatsappShellPackMessage || showroomDefault!.whatsappShellPackMessage,
      }
    : {
        ...product,
        price: resolvedPriceBRL,
        priceCents: resolvedPriceCents,
        completePrice:
          typeof product.completePrice === 'number' && product.completePrice > 0
            ? product.completePrice
            : resolvedPriceBRL,
        completePriceCents:
          typeof product.completePriceCents === 'number' && product.completePriceCents > 0
            ? Math.round(product.completePriceCents)
            : resolvedPriceCents,
        showPrice: true,
        isProvisionalPrice,
      };

  const supportsShellPack = isProductShellPackCompatible(mergedBase);
  const purchaseConfigurations =
    mergedBase.purchaseConfigurations && mergedBase.purchaseConfigurations.length > 0
      ? mergedBase.purchaseConfigurations
      : supportsShellPack
        ? (['complete', 'shell_pack'] as const)
        : (['complete'] as const);

  const shellPackCents =
    typeof mergedBase.shellPackPriceCents === 'number' && mergedBase.shellPackPriceCents > 0
      ? Math.round(mergedBase.shellPackPriceCents)
      : typeof mergedBase.shellPackPrice === 'number' && mergedBase.shellPackPrice > 0
        ? reaisToCents(mergedBase.shellPackPrice)
        : undefined;

  const promoCents =
    typeof mergedBase.promotionalPriceCents === 'number' && mergedBase.promotionalPriceCents > 0
      ? Math.round(mergedBase.promotionalPriceCents)
      : typeof mergedBase.promotionalPrice === 'number' && mergedBase.promotionalPrice > 0
        ? reaisToCents(mergedBase.promotionalPrice)
        : undefined;

  return {
    ...mergedBase,
    defaultPrice: DEFAULT_PRODUCT_PRICE_BRL,
    defaultPriceCents: DEFAULT_PRODUCT_PRICE_CENTS,
    ...(shellPackCents ? { shellPackPriceCents: shellPackCents } : {}),
    ...(promoCents ? { promotionalPriceCents: promoCents } : {}),
    supportsShellPack,
    purchaseConfigurations: [...purchaseConfigurations],
    maxNoInterestInstallments:
      mergedBase.maxNoInterestInstallments ?? DEFAULT_MAX_NO_INTEREST_INSTALLMENTS,
    maxWithInterestInstallments:
      mergedBase.maxWithInterestInstallments ?? DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS,
    commercialUpdatedAt:
      mergedBase.commercialUpdatedAt ||
      (typeof mergedBase.updatedAt === 'string' && mergedBase.updatedAt
        ? mergedBase.updatedAt
        : '2026-12-05T12:12:00Z'),
    ...(showroomDefault?.whatsappCompleteMessage && !mergedBase.whatsappCompleteMessage
      ? { whatsappCompleteMessage: showroomDefault.whatsappCompleteMessage }
      : {}),
    ...(showroomDefault?.whatsappShellPackMessage && !mergedBase.whatsappShellPackMessage
      ? { whatsappShellPackMessage: showroomDefault.whatsappShellPackMessage }
      : {}),
    ...(showroomDefault?.videos?.length && (!mergedBase.videos || mergedBase.videos.length === 0)
      ? { videos: showroomDefault.videos }
      : {}),
  };
}

export function generateSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}-${ts}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

export function generateProtocol(prefix: 'ORC' | 'OS' | 'PED'): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${num}`;
}

export async function recordAuditLog(params: {
  actorUid: string;
  actorEmail: string;
  actorRole: 'funcionario' | 'administrador';
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
}): Promise<void> {
  const id = generateSafeId('log');
  try {
    await setDoc(doc(db, 'audit_logs', id), {
      id,
      actorUid: params.actorUid,
      actorEmail: clampStr(params.actorEmail, VALIDATION_LIMITS.emailMaxLength),
      actorRole: params.actorRole,
      action: clampStr(params.action, 80),
      targetCollection: clampStr(params.targetCollection, 60),
      targetId: clampStr(params.targetId, 128),
      summary: clampStr(params.summary, VALIDATION_LIMITS.summaryMaxLength),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `audit_logs/${id}`);
  }
}

export interface PublicCatalogBundle {
  products: Product[];
  categories: Category[];
  brands: Brand[];
  banners: Banner[];
  posts: ContentPost[];
  settings: StoreSettings;
  usingDemoFallback: boolean;
}

const DEFAULT_PUBLIC_SETTINGS: StoreSettings = {
  id: 'public',
  companyName: STORE_INFO.companyName,
  tradeName: STORE_INFO.tradeName,
  phone: STORE_INFO.phone,
  whatsappNumber: STORE_INFO.whatsappNumber,
  address: STORE_INFO.address,
  instagramUrl: STORE_INFO.instagramUrl,
  storeHours: STORE_INFO.storeHours,
  transactionalCommerceEnabled: false,
  updatedAt: '2026-11-01T12:00:00Z',
  updatedBy: 'system',
};

export async function fetchPublicCatalogData(): Promise<PublicCatalogBundle> {
  try {
    const [prodSnap, catSnap, brandSnap, bannerSnap, postSnap, settingsSnap] = await Promise.all([
      getDocs(query(collection(db, 'products'), where('active', '==', true))),
      getDocs(query(collection(db, 'categories'), where('active', '==', true))),
      getDocs(query(collection(db, 'brands'), where('active', '==', true))),
      getDocs(query(collection(db, 'banners'), where('active', '==', true))),
      getDocs(query(collection(db, 'content_posts'), where('active', '==', true))),
      getDoc(doc(db, 'settings', 'public')),
    ]);

    const dbProducts = prodSnap.docs.map((d) => d.data() as Product);
    const dbCategories = catSnap.docs
      .map((d) => d.data() as Category)
      .sort((a, b) => a.order - b.order);
    const dbBrands = brandSnap.docs
      .map((d) => d.data() as Brand)
      .sort((a, b) => a.name.localeCompare(b.name));
    const dbBanners = bannerSnap.docs
      .map((d) => d.data() as Banner)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    const dbPosts = postSnap.docs.map((d) => d.data() as ContentPost);

    const realDbProducts = dbProducts.filter((p) => !p.isDemo);
    const dbProductIdSet = new Set(dbProducts.map((p) => p.id));

    const mergedRealProducts: Product[] = [...realDbProducts];
    for (const showroomItem of REAL_SHOWROOM_PRODUCTS) {
      if (!dbProductIdSet.has(showroomItem.id)) {
        mergedRealProducts.push(showroomItem);
      }
    }

    const usingDemoFallback = mergedRealProducts.length === 0 && dbProducts.length === 0;

    const fallbackCategories: Category[] = INITIAL_CATEGORIES.map((c) => ({
      ...c,
      active: true,
      createdAt: '',
      updatedAt: '',
    }));

    const mergedCategories = [...dbCategories];
    for (const defCat of fallbackCategories) {
      if (!mergedCategories.some((c) => c.id === defCat.id || c.slug === defCat.slug)) {
        mergedCategories.push(defCat);
      }
    }
    mergedCategories.sort((a, b) => a.order - b.order);

    const fallbackBrands: Brand[] = INITIAL_BRANDS.map((b) => ({
      ...b,
      active: true,
      createdAt: '',
      updatedAt: '',
    }));

    const mergedBrands = [...dbBrands];
    for (const defBrand of fallbackBrands) {
      if (!mergedBrands.some((b) => b.id === defBrand.id || b.slug === defBrand.slug)) {
        mergedBrands.push(defBrand);
      }
    }
    mergedBrands.sort((a, b) => a.name.localeCompare(b.name));

    return {
      products: (usingDemoFallback
        ? DEMO_PRODUCTS
        : mergedRealProducts.length > 0
          ? mergedRealProducts
          : dbProducts
      ).map(hydrateProductCommercialDefaults),
      categories: mergedCategories,
      brands: mergedBrands,
      banners: dbBanners.length > 0 ? dbBanners : DEMO_BANNERS,
      posts: dbPosts.length > 0 ? dbPosts : DEMO_CONTENT_POSTS,
      settings: settingsSnap.exists()
        ? (settingsSnap.data() as StoreSettings)
        : DEFAULT_PUBLIC_SETTINGS,
      usingDemoFallback,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchProductById(productId: string): Promise<Product | null> {
  const showroomMatch = REAL_SHOWROOM_PRODUCTS.find((p) => p.id === productId);
  const demoMatch = DEMO_PRODUCTS.find((p) => p.id === productId);
  try {
    const snap = await getDoc(doc(db, 'products', productId));
    if (snap.exists()) {
      return hydrateProductCommercialDefaults(snap.data() as Product);
    }
    const fallback = showroomMatch ?? demoMatch ?? null;
    return fallback ? hydrateProductCommercialDefaults(fallback) : null;
  } catch (error) {
    if (showroomMatch) return hydrateProductCommercialDefaults(showroomMatch);
    if (demoMatch) return hydrateProductCommercialDefaults(demoMatch);
    handleFirestoreError(error, OperationType.GET, `products/${productId}`);
  }
}

export async function incrementProductView(product: Product): Promise<void> {
  if (product.isDemo) return;
  try {
    await updateDoc(doc(db, 'products', product.id), {
      viewsCount: (product.viewsCount || 0) + 1,
    });
  } catch {
    // Non-critical telemetry for verified viewers
  }
}

export async function createQuote(params: {
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  productId?: string;
  productName?: string;
  subject: string;
  message: string;
}): Promise<Quote> {
  const id = generateSafeId('orc');
  const protocol = generateProtocol('ORC');
  const payload = {
    id,
    protocol,
    userId: params.userId,
    customerName: clampStr(params.customerName, VALIDATION_LIMITS.displayNameMaxLength),
    customerPhone: clampStr(params.customerPhone, VALIDATION_LIMITS.phoneMaxLength),
    customerEmail: clampStr(params.customerEmail, VALIDATION_LIMITS.emailMaxLength),
    ...(params.productId ? { productId: clampStr(params.productId, 128) } : {}),
    ...(params.productName ? { productName: clampStr(params.productName, 180) } : {}),
    subject: clampStr(params.subject, VALIDATION_LIMITS.subjectMaxLength),
    message: clampStr(params.message, VALIDATION_LIMITS.messageMaxLength),
    status: 'Recebido' as const,
    history: [
      {
        status: 'Recebido',
        note: 'Solicitação enviada pela plataforma JM DRUMS 360°.',
        actorName: clampStr(params.customerName, 80),
        timestamp: new Date().toISOString(),
      },
    ],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: params.userId,
  };

  try {
    await setDoc(doc(db, 'quotes', id), payload);
    return payload as unknown as Quote;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `quotes/${id}`);
  }
}

export async function fetchUserQuotes(userId: string): Promise<Quote[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'quotes'), where('userId', '==', userId), orderBy('createdAt', 'desc')),
    );
    return snap.docs.map((d) => d.data() as Quote);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'quotes');
  }
}

export async function createServiceOrder(params: {
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  instrumentType: string;
  brandModel?: string;
  problemDescription: string;
  desiredService: string;
  imageUrls: string[];
}): Promise<ServiceOrder> {
  const id = generateSafeId('os');
  const protocol = generateProtocol('OS');
  const payload = {
    id,
    protocol,
    userId: params.userId,
    customerName: clampStr(params.customerName, VALIDATION_LIMITS.displayNameMaxLength),
    customerPhone: clampStr(params.customerPhone, VALIDATION_LIMITS.phoneMaxLength),
    customerEmail: clampStr(params.customerEmail, VALIDATION_LIMITS.emailMaxLength),
    instrumentType: clampStr(params.instrumentType, 80),
    ...(params.brandModel ? { brandModel: clampStr(params.brandModel, 160) } : {}),
    problemDescription: clampStr(params.problemDescription, VALIDATION_LIMITS.problemMaxLength),
    desiredService: clampStr(params.desiredService, VALIDATION_LIMITS.desiredServiceMaxLength),
    imageUrls: params.imageUrls.slice(0, 10),
    status: 'Solicitação recebida' as const,
    history: [
      {
        status: 'Solicitação recebida',
        note: 'Ordem de serviço aberta pelo cliente na plataforma.',
        actorName: clampStr(params.customerName, 80),
        timestamp: new Date().toISOString(),
      },
    ],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    updatedBy: params.userId,
  };

  try {
    await setDoc(doc(db, 'service_orders', id), payload);

    // Record service_images metadata docs for uploaded files
    if (params.imageUrls.length > 0) {
      const batch = writeBatch(db);
      params.imageUrls.slice(0, 10).forEach((url, idx) => {
        const imgId = generateSafeId(`simg${idx}`);
        batch.set(doc(db, 'service_images', imgId), {
          id: imgId,
          serviceOrderId: id,
          url: clampStr(url, VALIDATION_LIMITS.urlMaxLength),
          stage: 'entrada',
          uploadedBy: params.userId,
          createdAt: serverTimestamp(),
        });
      });
      await batch.commit();
    }

    return payload as unknown as ServiceOrder;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `service_orders/${id}`);
  }
}

export async function fetchUserServiceOrders(userId: string): Promise<ServiceOrder[]> {
  try {
    const snap = await getDocs(
      query(
        collection(db, 'service_orders'),
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
      ),
    );
    return snap.docs.map((d) => d.data() as ServiceOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'service_orders');
  }
}

export async function respondClientServiceApproval(params: {
  order: ServiceOrder;
  userId: string;
  userName: string;
  decision: 'Serviço aprovado' | 'Cancelado';
}): Promise<void> {
  const newHistory = [
    ...(params.order.history || []),
    {
      status: params.decision,
      note:
        params.decision === 'Serviço aprovado'
          ? 'Cliente aprovou o orçamento pela Área do Cliente.'
          : 'Cliente cancelou a solicitação.',
      actorName: clampStr(params.userName, 80),
      timestamp: new Date().toISOString(),
    },
  ];
  try {
    await updateDoc(doc(db, 'service_orders', params.order.id), {
      status: params.decision,
      history: newHistory,
      updatedAt: serverTimestamp(),
      updatedBy: params.userId,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `service_orders/${params.order.id}`);
  }
}

export async function fetchUserFavorites(userId: string): Promise<Favorite[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'favorites'), where('userId', '==', userId)),
    );
    return snap.docs.map((d) => d.data() as Favorite);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'favorites');
  }
}

export async function toggleFavoriteProduct(
  userId: string,
  productId: string,
  existingFav?: Favorite,
): Promise<boolean> {
  if (existingFav) {
    try {
      await deleteDoc(doc(db, 'favorites', existingFav.id));
      return false;
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `favorites/${existingFav.id}`);
    }
  } else {
    const id = `${userId}_${productId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
    try {
      await setDoc(doc(db, 'favorites', id), {
        id,
        userId,
        productId,
        createdAt: serverTimestamp(),
      });
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `favorites/${id}`);
    }
  }
}

export async function fetchUserOrders(userId: string): Promise<Order[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'orders'), where('userId', '==', userId), orderBy('createdAt', 'desc')),
    );
    return snap.docs.map((d) => d.data() as Order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

// ==================== ADMIN & STAFF SERVICES ====================

export interface AdminDashboardBundle {
  products: Product[];
  firestoreProductIds: string[];
  categories: Category[];
  brands: Brand[];
  inventory: InventoryItem[];
  quotes: Quote[];
  serviceOrders: ServiceOrder[];
  users: UserProfile[];
  roles: RoleAssignment[];
  banners: Banner[];
  posts: ContentPost[];
  settings: StoreSettings;
  auditLogs: AuditLog[];
}

export async function fetchAdminDashboardData(): Promise<AdminDashboardBundle> {
  try {
    const [
      prodRes,
      catRes,
      brandRes,
      invRes,
      quoteRes,
      osRes,
      userRes,
      roleRes,
      bannerRes,
      postRes,
      settingsRes,
      auditRes,
    ] = await Promise.allSettled([
      getDocs(collection(db, 'products')),
      getDocs(collection(db, 'categories')),
      getDocs(collection(db, 'brands')),
      getDocs(collection(db, 'inventory')),
      getDocs(collection(db, 'quotes')),
      getDocs(collection(db, 'service_orders')),
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'roles')),
      getDocs(collection(db, 'banners')),
      getDocs(collection(db, 'content_posts')),
      getDoc(doc(db, 'settings', 'public')),
      getDocs(collection(db, 'audit_logs')),
    ]);

    const dbProductsList =
      prodRes.status === 'fulfilled'
        ? prodRes.value.docs.map((d) => d.data() as Product)
        : (await getDocs(query(collection(db, 'products'), where('active', '==', true)))).docs.map(
            (d) => d.data() as Product,
          );

    const firestoreProductIds = dbProductsList.map((p) => p.id);
    const dbProductIdSet = new Set(firestoreProductIds);
    const products = [...dbProductsList];
    for (const showroomItem of REAL_SHOWROOM_PRODUCTS) {
      if (!dbProductIdSet.has(showroomItem.id)) {
        products.push(showroomItem);
      }
    }

    const dbCategoriesList =
      catRes.status === 'fulfilled'
        ? catRes.value.docs.map((d) => d.data() as Category)
        : (await getDocs(query(collection(db, 'categories'), where('active', '==', true)))).docs.map(
            (d) => d.data() as Category,
          );

    const categories = [...dbCategoriesList];
    for (const defCat of INITIAL_CATEGORIES) {
      if (!categories.some((c) => c.id === defCat.id || c.slug === defCat.slug)) {
        categories.push({ ...defCat, active: true, createdAt: '', updatedAt: '' });
      }
    }
    categories.sort((a, b) => a.order - b.order);

    const dbBrandsList =
      brandRes.status === 'fulfilled'
        ? brandRes.value.docs.map((d) => d.data() as Brand)
        : (await getDocs(query(collection(db, 'brands'), where('active', '==', true)))).docs.map(
            (d) => d.data() as Brand,
          );

    const brands = [...dbBrandsList];
    for (const defBrand of INITIAL_BRANDS) {
      if (!brands.some((b) => b.id === defBrand.id || b.slug === defBrand.slug)) {
        brands.push({ ...defBrand, active: true, createdAt: '', updatedAt: '' });
      }
    }
    brands.sort((a, b) => a.name.localeCompare(b.name));

    const banners =
      bannerRes.status === 'fulfilled'
        ? bannerRes.value.docs
            .map((d) => d.data() as Banner)
            .sort((a, b) => a.sortOrder - b.sortOrder)
        : (await getDocs(query(collection(db, 'banners'), where('active', '==', true)))).docs
            .map((d) => d.data() as Banner)
            .sort((a, b) => a.sortOrder - b.sortOrder);

    const posts =
      postRes.status === 'fulfilled'
        ? postRes.value.docs.map((d) => d.data() as ContentPost)
        : (
            await getDocs(query(collection(db, 'content_posts'), where('active', '==', true)))
          ).docs.map((d) => d.data() as ContentPost);

    return {
      products: products.map(hydrateProductCommercialDefaults),
      firestoreProductIds,
      categories,
      brands,
      inventory:
        invRes.status === 'fulfilled'
          ? invRes.value.docs.map((d) => d.data() as InventoryItem)
          : [],
      quotes:
        quoteRes.status === 'fulfilled'
          ? quoteRes.value.docs.map((d) => d.data() as Quote)
          : [],
      serviceOrders:
        osRes.status === 'fulfilled'
          ? osRes.value.docs.map((d) => d.data() as ServiceOrder)
          : [],
      users:
        userRes.status === 'fulfilled'
          ? userRes.value.docs.map((d) => d.data() as UserProfile)
          : [],
      roles:
        roleRes.status === 'fulfilled'
          ? roleRes.value.docs.map((d) => d.data() as RoleAssignment)
          : [],
      banners,
      posts,
      settings:
        settingsRes.status === 'fulfilled' && settingsRes.value.exists()
          ? (settingsRes.value.data() as StoreSettings)
          : DEFAULT_PUBLIC_SETTINGS,
      auditLogs:
        auditRes.status === 'fulfilled'
          ? auditRes.value.docs.map((d) => d.data() as AuditLog)
          : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_dashboard');
  }
}

function normalizeSearchToken(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function slugifySafeId(prefix: string, name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const base = slug || Date.now().toString(36);
  return `${prefix}-${base}`.slice(0, 60);
}

export function findPotentialDuplicateProducts(
  existingProducts: Product[],
  candidate: { name: string; brandName: string; model: string; excludeId?: string | null },
): Product[] {
  const normName = normalizeSearchToken(candidate.name);
  const normBrand = normalizeSearchToken(candidate.brandName);
  const normModel = normalizeSearchToken(candidate.model);

  if (!normName && !normModel) return [];

  return existingProducts.filter((p) => {
    if (p.isDemo) return false;
    if (candidate.excludeId && p.id === candidate.excludeId) return false;

    const pName = normalizeSearchToken(p.name);
    const pBrand = normalizeSearchToken(p.brandName);
    const pModel = normalizeSearchToken(p.model);

    const exactNameMatch = normName.length >= 4 && pName === normName;
    const brandAndModelMatch =
      normBrand.length >= 2 &&
      normModel.length >= 2 &&
      normBrand !== 'nao informado' &&
      normModel !== 'nao informado' &&
      pBrand === normBrand &&
      (pModel === normModel || pModel.includes(normModel) || normModel.includes(pModel));

    const strongNameOverlap =
      normName.length >= 8 && (pName.includes(normName) || normName.includes(pName));

    return exactNameMatch || brandAndModelMatch || strongNameOverlap;
  });
}

export async function ensureBrandAdmin(
  brandNameInput: string,
  existingBrands: Array<Pick<Brand, 'id' | 'name' | 'slug'>>,
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<Pick<Brand, 'id' | 'name' | 'slug'>> {
  const trimmed = clampStr(brandNameInput, VALIDATION_LIMITS.brandNameMaxLength) || 'Sem marca';
  const normTarget = normalizeSearchToken(trimmed);

  const matched = existingBrands.find(
    (b) => normalizeSearchToken(b.name) === normTarget || normalizeSearchToken(b.slug) === normTarget,
  );
  if (matched) return matched;

  const slug = slugifySafeId('brand', trimmed);
  const cleanSlug = slug.replace(/^brand-/, '');
  const newBrandPayload = {
    id: slug,
    name: trimmed,
    slug: cleanSlug || slug,
    active: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'brands', slug), newBrandPayload);
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CREATE_BRAND',
      targetCollection: 'brands',
      targetId: slug,
      summary: `Cadastrou marca "${trimmed}" via Cadastro Inteligente`,
    });
    return {
      id: slug,
      name: trimmed,
      slug: cleanSlug || slug,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `brands/${slug}`);
  }
}

export async function ensureCategoryAdmin(
  categoryNameInput: string,
  existingCategories: Array<Pick<Category, 'id' | 'name' | 'slug'>>,
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<Pick<Category, 'id' | 'name' | 'slug'>> {
  const trimmed = clampStr(categoryNameInput, 80) || 'Baterias completas';
  const normTarget = normalizeSearchToken(trimmed);

  const matched = existingCategories.find(
    (c) =>
      normalizeSearchToken(c.name) === normTarget ||
      normalizeSearchToken(c.slug) === normTarget,
  );
  if (matched) return matched;

  const fallback =
    existingCategories.find((c) => c.id === 'cat-baterias-completas') ||
    existingCategories[0] || {
      id: 'cat-baterias-completas',
      name: 'Baterias completas',
      slug: 'baterias-completas',
    };

  if (actor.role !== 'administrador') {
    return fallback;
  }

  const id = slugifySafeId('cat', trimmed);
  const cleanSlug = id.replace(/^cat-/, '') || id;

  try {
    await saveCategoryAdmin(
      {
        id,
        name: trimmed,
        slug: cleanSlug,
        order: existingCategories.length + 1,
        active: true,
      },
      true,
      actor,
    );
    return {
      id,
      name: trimmed,
      slug: cleanSlug,
    };
  } catch {
    return fallback;
  }
}

export async function publishStagedProductAdmin(params: {
  productId: string;
  analysis: import('@/src/types/domain').SmartCatalogAnalysis;
  photos: Array<{
    url: string;
    componentTag: string;
    visualNotes: string;
    isPrimary: boolean;
  }>;
  videos?: ProductVideo[];
  commercialPricing?: StagedCommercialPricing;
  existingProducts: Product[];
  firestoreProductIds?: string[];
  existingCategories: Array<Pick<Category, 'id' | 'name' | 'slug'>>;
  existingBrands: Array<Pick<Brand, 'id' | 'name' | 'slug'>>;
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' };
}): Promise<{ productId: string; alreadyExists: boolean }> {
  const existingFirestoreSnap = await getDoc(doc(db, 'products', params.productId));
  if (existingFirestoreSnap.exists()) {
    return { productId: params.productId, alreadyExists: true };
  }

  const resolvedBrand = await ensureBrandAdmin(
    params.analysis.brandName,
    params.existingBrands,
    params.actor,
  );
  const resolvedCategory = await ensureCategoryAdmin(
    params.analysis.categoryName,
    params.existingCategories,
    params.actor,
  );

  const orderedPhotos = [...params.photos].sort((a, b) =>
    a.isPrimary === b.isPrimary ? 0 : a.isPrimary ? -1 : 1,
  );

  const pricing = params.commercialPricing;
  const hasExplicitStagePrice = typeof pricing?.price === 'number' && pricing.price > 0;
  const stagePrice = hasExplicitStagePrice ? pricing.price : DEFAULT_PRODUCT_PRICE_BRL;
  const stageCompletePrice =
    typeof pricing?.completePrice === 'number' && pricing.completePrice > 0
      ? pricing.completePrice
      : stagePrice;
  const supportsShellPack =
    pricing?.supportsShellPack ??
    isProductShellPackCompatible({
      categoryName: resolvedCategory.name,
      subcategory: params.analysis.subcategory,
      name: params.analysis.name,
      supportsShellPack: undefined,
      purchaseConfigurations: pricing?.purchaseConfigurations,
    });

  await saveProductAdmin(
    {
      id: params.productId,
      name: params.analysis.name,
      brandId: resolvedBrand.id,
      brandName: resolvedBrand.name,
      model: params.analysis.model,
      categoryId: resolvedCategory.id,
      categoryName: resolvedCategory.name,
      subcategory: params.analysis.subcategory,
      condition: params.analysis.condition,
      manufacturingPeriod: params.analysis.manufacturingPeriod,
      yearKnown: params.analysis.yearKnown,
      year: params.analysis.year,
      shellMaterial: params.analysis.shellMaterial,
      componentMeasurements: params.analysis.componentMeasurements,
      hardwareAndAccessories: params.analysis.hardwareAndAccessories,
      finishAndColor: params.analysis.finishAndColor,
      color: params.analysis.color,
      conservationState: params.analysis.conservationState || 'Excelente',
      originality: params.analysis.originality,
      importantNotes: params.analysis.importantNotes,
      usageMarks: params.analysis.usageMarks,
      isRareOrVintage: params.analysis.isRareOrVintage,
      partZone: params.analysis.partZone,
      description: params.analysis.commercialDescription,
      specs: params.analysis.specsSummary,
      price: stagePrice,
      priceCents: reaisToCents(stagePrice),
      defaultPrice: DEFAULT_PRODUCT_PRICE_BRL,
      defaultPriceCents: DEFAULT_PRODUCT_PRICE_CENTS,
      completePrice: stageCompletePrice,
      completePriceCents: reaisToCents(stageCompletePrice),
      ...(pricing?.shellPackPrice !== undefined
        ? {
            shellPackPrice: pricing.shellPackPrice,
            shellPackPriceCents: reaisToCents(pricing.shellPackPrice),
          }
        : {}),
      ...(pricing?.paymentConditions ? { paymentConditions: pricing.paymentConditions } : {}),
      supportsShellPack,
      purchaseConfigurations:
        pricing?.purchaseConfigurations ??
        (supportsShellPack ? ['complete', 'shell_pack'] : ['complete']),
      maxNoInterestInstallments:
        pricing?.maxNoInterestInstallments ?? DEFAULT_MAX_NO_INTEREST_INSTALLMENTS,
      maxWithInterestInstallments:
        pricing?.maxWithInterestInstallments ?? DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS,
      ...(pricing?.interestRatePercent !== undefined
        ? { interestRatePercent: pricing.interestRatePercent }
        : {}),
      isProvisionalPrice: !hasExplicitStagePrice,
      commercialUpdatedAt: new Date().toISOString(),
      ...(pricing?.whatsappCompleteMessage
        ? { whatsappCompleteMessage: pricing.whatsappCompleteMessage }
        : {}),
      ...(pricing?.whatsappShellPackMessage
        ? { whatsappShellPackMessage: pricing.whatsappShellPackMessage }
        : {}),
      commercialStatus: pricing?.commercialStatus ?? 'Disponível',
      showPrice: pricing?.showPrice ?? true,
      stockQty: params.analysis.suggestedStockQty || 1,
      available: pricing?.available ?? true,
      publicationStatus: 'publicado',
      active: true,
      featured: true,
      isDemo: false,
      imageUrls: orderedPhotos.map((p) => p.url),
      imageMetadata: orderedPhotos.map((p, idx) => ({
        url: p.url,
        componentTag: p.componentTag,
        visualNotes: p.visualNotes,
        isPrimary: idx === 0,
        sortOrder: idx,
      })),
      ...(params.videos?.length ? { videos: params.videos } : {}),
      fieldProvenance: params.analysis.fieldProvenance,
      updatedBy: params.actor.uid,
    },
    true,
    params.actor,
  );

  return { productId: params.productId, alreadyExists: false };
}

export async function syncPendingShowroomProductsAdmin(params: {
  existingCategories: Array<Pick<Category, 'id' | 'name' | 'slug'>>;
  existingBrands: Array<Pick<Brand, 'id' | 'name' | 'slug'>>;
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' };
}): Promise<{ createdCount: number; skippedCount: number }> {
  let createdCount = 0;
  let skippedCount = 0;

  for (const stage of STAGED_CATALOG_PRODUCTS) {
    const res = await publishStagedProductAdmin({
      productId: stage.suggestedProductId,
      analysis: stage.analysis,
      photos: stage.photos,
      videos: stage.videos,
      commercialPricing: stage.commercialPricing,
      existingProducts: [],
      existingCategories: params.existingCategories,
      existingBrands: params.existingBrands,
      actor: params.actor,
    });
    if (res.alreadyExists) {
      skippedCount++;
    } else {
      createdCount++;
    }
  }

  return { createdCount, skippedCount };
}

function sanitizeMeasurements(list?: ComponentMeasurement[]): ComponentMeasurement[] | undefined {
  if (!list || list.length === 0) return undefined;
  return list
    .filter((m) => m && (m.component?.trim() || m.diameter?.trim() || m.depth?.trim()))
    .slice(0, 25)
    .map((m) => ({
      component: clampStr(m.component, 60) || 'Componente',
      diameter: clampStr(m.diameter, 30),
      depth: clampStr(m.depth, 30),
      notes: clampStr(m.notes, 160),
    }));
}

function sanitizeImageMetadata(
  list?: ProductImageMetadata[],
): ProductImageMetadata[] | undefined {
  if (!list || list.length === 0) return undefined;
  return list
    .filter((item) => item && item.url?.trim())
    .slice(0, 12)
    .map((item, idx) => ({
      url: clampStr(item.url, VALIDATION_LIMITS.urlMaxLength),
      componentTag: clampStr(item.componentTag, VALIDATION_LIMITS.componentTagMaxLength) || 'Geral',
      visualNotes: clampStr(item.visualNotes, VALIDATION_LIMITS.visualNotesMaxLength),
      isPrimary: Boolean(item.isPrimary),
      sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : idx,
    }));
}

function sanitizeProvenance(
  provenance?: Record<string, FieldProvenanceEntry>,
): Record<string, FieldProvenanceEntry> | undefined {
  if (!provenance) return undefined;
  const entries = Object.entries(provenance).slice(0, 30);
  if (entries.length === 0) return undefined;
  const clean: Record<string, FieldProvenanceEntry> = {};
  for (const [key, val] of entries) {
    const safeKey = clampStr(key, 60);
    if (!safeKey || !val) continue;
    clean[safeKey] = {
      source: val.source || 'nao_informado',
      note: clampStr(val.note, 200),
    };
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

function sanitizeProductVideos(list?: ProductVideo[]): ProductVideo[] | undefined {
  if (!list || list.length === 0) return undefined;
  const cleaned = list
    .filter((item) => item && typeof item.url === 'string' && item.url.trim().length > 0)
    .slice(0, 8)
    .map((item, idx) => ({
      id: clampStr(item.id, 64) || `video-${idx + 1}`,
      url: clampStr(item.url, VALIDATION_LIMITS.urlMaxLength),
      title: clampStr(item.title, 140) || 'Conheça este instrumento em detalhes',
      ...(item.posterUrl?.trim()
        ? { posterUrl: clampStr(item.posterUrl, VALIDATION_LIMITS.urlMaxLength) }
        : {}),
      mimeType: clampStr(item.mimeType, 40) || 'video/mp4',
      sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : idx,
      ...(typeof item.positionInGallery === 'number' && item.positionInGallery >= 1
        ? { positionInGallery: Math.floor(item.positionInGallery) }
        : { positionInGallery: 1 + idx }),
      autoplayWhenVisible: item.autoplayWhenVisible !== false,
      mutedByDefault: item.mutedByDefault !== false,
      loop: item.loop !== false,
      ...(item.notes?.trim() ? { notes: clampStr(item.notes, 300) } : {}),
    }));
  return cleaned.length > 0 ? cleaned : undefined;
}

export async function saveProductAdmin(
  product: Omit<Product, 'createdAt' | 'updatedAt' | 'viewsCount'> & { viewsCount?: number },
  isNew: boolean,
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<void> {
  const cleanMeasurements = sanitizeMeasurements(product.componentMeasurements);
  const cleanImageMetadata = sanitizeImageMetadata(product.imageMetadata);
  const cleanVideos = sanitizeProductVideos(product.videos);
  const cleanProvenance = sanitizeProvenance(product.fieldProvenance);
  const safeImages = (product.imageUrls || [])
    .map((u) => clampStr(u, VALIDATION_LIMITS.urlMaxLength))
    .filter(Boolean)
    .slice(0, 12);

  const safeYear =
    product.yearKnown &&
    product.year &&
    Number(product.year) >= 1920 &&
    Number(product.year) <= 2035
      ? Math.round(Number(product.year))
      : undefined;

  const inputPrice = Number(product.price) || 0;
  const hasExplicitPrice = inputPrice > 0;
  const normalizedPrice = hasExplicitPrice ? inputPrice : DEFAULT_PRODUCT_PRICE_BRL;
  const normalizedPriceCents = reaisToCents(normalizedPrice);
  const normalizedCompletePrice =
    typeof product.completePrice === 'number' && product.completePrice > 0
      ? product.completePrice
      : normalizedPrice;
  const normalizedCompleteCents = reaisToCents(normalizedCompletePrice);
  const normalizedShellPackPrice =
    typeof product.shellPackPrice === 'number' && product.shellPackPrice > 0
      ? product.shellPackPrice
      : undefined;
  const normalizedPromoPrice =
    typeof product.promotionalPrice === 'number' && product.promotionalPrice > 0
      ? product.promotionalPrice
      : undefined;
  const normalizedIsProvisional =
    typeof product.isProvisionalPrice === 'boolean'
      ? !hasExplicitPrice || product.isProvisionalPrice
      : !hasExplicitPrice;
  const normalizedSupportsShellPack = isProductShellPackCompatible({
    categoryName: product.categoryName,
    subcategory: product.subcategory,
    name: product.name,
    supportsShellPack: product.supportsShellPack,
    purchaseConfigurations: product.purchaseConfigurations,
  });

  const payload = {
    id: product.id,
    name: clampStr(product.name, VALIDATION_LIMITS.productNameMaxLength),
    brandId: product.brandId,
    brandName: clampStr(product.brandName, VALIDATION_LIMITS.brandNameMaxLength),
    model: clampStr(product.model, VALIDATION_LIMITS.modelMaxLength) || 'Não informado',
    categoryId: product.categoryId,
    categoryName: clampStr(product.categoryName, VALIDATION_LIMITS.brandNameMaxLength),
    ...(product.subcategory?.trim()
      ? { subcategory: clampStr(product.subcategory, VALIDATION_LIMITS.subcategoryMaxLength) }
      : {}),
    condition: product.condition,
    ...(product.manufacturingPeriod?.trim()
      ? {
          manufacturingPeriod: clampStr(
            product.manufacturingPeriod,
            VALIDATION_LIMITS.manufacturingPeriodMaxLength,
          ),
        }
      : {}),
    yearKnown: Boolean(product.yearKnown && safeYear),
    ...(safeYear ? { year: safeYear } : {}),
    ...(product.shellMaterial?.trim()
      ? {
          shellMaterial: clampStr(
            product.shellMaterial,
            VALIDATION_LIMITS.shellMaterialMaxLength,
          ),
        }
      : {}),
    ...(cleanMeasurements ? { componentMeasurements: cleanMeasurements } : {}),
    ...(product.hardwareAndAccessories?.trim()
      ? {
          hardwareAndAccessories: clampStr(
            product.hardwareAndAccessories,
            VALIDATION_LIMITS.hardwareAndAccessoriesMaxLength,
          ),
        }
      : {}),
    ...(product.finishAndColor?.trim()
      ? {
          finishAndColor: clampStr(
            product.finishAndColor,
            VALIDATION_LIMITS.finishAndColorMaxLength,
          ),
        }
      : {}),
    ...(product.color?.trim()
      ? { color: clampStr(product.color, VALIDATION_LIMITS.colorMaxLength) }
      : {}),
    ...(product.conservationState?.trim()
      ? {
          conservationState: clampStr(
            product.conservationState,
            VALIDATION_LIMITS.conservationStateMaxLength,
          ),
        }
      : {}),
    ...(product.originality?.trim()
      ? {
          originality: clampStr(product.originality, VALIDATION_LIMITS.originalityMaxLength),
        }
      : {}),
    ...(product.importantNotes?.trim()
      ? {
          importantNotes: clampStr(
            product.importantNotes,
            VALIDATION_LIMITS.importantNotesMaxLength,
          ),
        }
      : {}),
    ...(product.usageMarks?.trim()
      ? { usageMarks: clampStr(product.usageMarks, VALIDATION_LIMITS.usageMarksMaxLength) }
      : {}),
    isRareOrVintage: Boolean(product.isRareOrVintage),
    partZone: product.partZone,
    description:
      clampStr(product.description, VALIDATION_LIMITS.descriptionMaxLength) ||
      clampStr(product.name, VALIDATION_LIMITS.productNameMaxLength),
    ...(product.specs?.trim()
      ? { specs: clampStr(product.specs, VALIDATION_LIMITS.specsMaxLength) }
      : {}),
    price: normalizedPrice,
    priceCents: normalizedPriceCents,
    defaultPrice: DEFAULT_PRODUCT_PRICE_BRL,
    defaultPriceCents: DEFAULT_PRODUCT_PRICE_CENTS,
    completePrice: normalizedCompletePrice,
    completePriceCents: normalizedCompleteCents,
    ...(normalizedShellPackPrice
      ? {
          shellPackPrice: normalizedShellPackPrice,
          shellPackPriceCents: reaisToCents(normalizedShellPackPrice),
        }
      : !isNew
        ? { shellPackPrice: deleteField(), shellPackPriceCents: deleteField() }
        : {}),
    ...(normalizedPromoPrice
      ? {
          promotionalPrice: normalizedPromoPrice,
          promotionalPriceCents: reaisToCents(normalizedPromoPrice),
        }
      : !isNew
        ? { promotionalPrice: deleteField(), promotionalPriceCents: deleteField() }
        : {}),
    ...(product.paymentConditions?.trim()
      ? {
          paymentConditions: clampStr(
            product.paymentConditions,
            VALIDATION_LIMITS.paymentConditionsMaxLength,
          ),
        }
      : {}),
    supportsShellPack: normalizedSupportsShellPack,
    purchaseConfigurations: normalizedSupportsShellPack
      ? (['complete', 'shell_pack'] as const)
      : (['complete'] as const),
    maxNoInterestInstallments: Math.max(
      1,
      Math.min(
        24,
        Math.round(
          Number(product.maxNoInterestInstallments) || DEFAULT_MAX_NO_INTEREST_INSTALLMENTS,
        ),
      ),
    ),
    maxWithInterestInstallments: Math.max(
      2,
      Math.min(
        36,
        Math.round(
          Number(product.maxWithInterestInstallments) || DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS,
        ),
      ),
    ),
    ...(typeof product.interestRatePercent === 'number' &&
    Number.isFinite(product.interestRatePercent) &&
    product.interestRatePercent > 0
      ? { interestRatePercent: Math.min(50, Number(product.interestRatePercent)) }
      : !isNew
        ? { interestRatePercent: deleteField() }
        : {}),
    isProvisionalPrice: normalizedIsProvisional,
    commercialUpdatedAt: product.commercialUpdatedAt || new Date().toISOString(),
    ...(product.whatsappCompleteMessage?.trim()
      ? { whatsappCompleteMessage: clampStr(product.whatsappCompleteMessage, 600) }
      : {}),
    ...(product.whatsappShellPackMessage?.trim()
      ? { whatsappShellPackMessage: clampStr(product.whatsappShellPackMessage, 600) }
      : {}),
    ...(product.commercialStatus ? { commercialStatus: product.commercialStatus } : {}),
    showPrice: hasExplicitPrice ? Boolean(product.showPrice) : true,
    stockQty: Math.max(0, Number(product.stockQty) || 0),
    available:
      product.commercialStatus === 'Reservado' || product.commercialStatus === 'Vendido'
        ? false
        : Boolean(product.available),
    ...(product.publicationStatus ? { publicationStatus: product.publicationStatus } : {}),
    active: Boolean(product.active),
    featured: Boolean(product.featured),
    isDemo: Boolean(product.isDemo),
    viewsCount: product.viewsCount ?? 0,
    imageUrls: safeImages,
    ...(cleanImageMetadata ? { imageMetadata: cleanImageMetadata } : {}),
    ...(cleanVideos
      ? { videos: cleanVideos }
      : !isNew
        ? { videos: deleteField() }
        : {}),
    ...(cleanProvenance ? { fieldProvenance: cleanProvenance } : {}),
    updatedAt: serverTimestamp(),
    updatedBy: actor.uid,
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'products', product.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'products', product.id), payload);
    }

    await setDoc(doc(db, 'inventory', `inv-${product.id}`), {
      id: `inv-${product.id}`,
      productId: product.id,
      sku: `JM-${product.id.slice(-6).toUpperCase()}`,
      quantity: payload.stockQty,
      minStock: 1,
      location: 'Showroom São Caetano do Sul',
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
    });

    // Sincroniza registros estruturados em product_images (com identificação por componente)
    try {
      const existingImgsSnap = await getDocs(
        query(collection(db, 'product_images'), where('productId', '==', product.id)),
      );
      const syncBatch = writeBatch(db);
      existingImgsSnap.docs.forEach((d) => syncBatch.delete(d.ref));

      const metaList: ProductImageMetadata[] =
        cleanImageMetadata ??
        safeImages.map((url, idx) => ({
          url,
          componentTag: idx === 0 ? 'Vista geral do kit' : 'Detalhe',
          isPrimary: idx === 0,
          sortOrder: idx,
        }));

      metaList.forEach((meta, idx) => {
        const imgId = `${product.id}_img_${idx}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
        syncBatch.set(doc(db, 'product_images', imgId), {
          id: imgId,
          productId: product.id,
          url: meta.url,
          alt: clampStr(`${payload.name} - ${meta.componentTag}`, 200),
          componentTag: meta.componentTag,
          ...(meta.visualNotes ? { visualNotes: meta.visualNotes } : {}),
          isPrimary: meta.isPrimary,
          sortOrder: meta.sortOrder,
          uploadedBy: actor.uid,
          createdAt: serverTimestamp(),
        });
      });
      await syncBatch.commit();
    } catch {
      // Não bloqueia o salvamento principal caso haja divergência eventual em product_images
    }

    const statusLabel =
      payload.publicationStatus === 'rascunho'
        ? 'Rascunho'
        : payload.publicationStatus === 'revisao'
          ? 'Em revisão'
          : payload.active
            ? 'Publicado'
            : 'Inativo';

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: isNew ? 'CREATE_PRODUCT' : 'UPDATE_PRODUCT',
      targetCollection: 'products',
      targetId: product.id,
      summary: `${isNew ? 'Cadastrou' : 'Atualizou'} produto "${payload.name}" (${statusLabel} · Disponível: ${payload.available ? 'Sim' : 'Não'})`,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `products/${product.id}`,
    );
  }
}

export async function deleteProductAdmin(
  productId: string,
  productName: string,
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'DELETE_PRODUCT',
      targetCollection: 'products',
      targetId: productId,
      summary: `Excluiu produto "${productName}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function updateQuoteAdmin(
  quote: Quote,
  updates: {
    status: Quote['status'];
    quotedValue?: number;
    adminNotes?: string;
    noteText: string;
  },
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<void> {
  const nextHistory = [
    ...(quote.history || []),
    {
      status: updates.status,
      note: clampStr(updates.noteText || `Status alterado para ${updates.status}`, 400),
      actorName: actor.email,
      timestamp: new Date().toISOString(),
    },
  ];
  try {
    await updateDoc(doc(db, 'quotes', quote.id), {
      status: updates.status,
      ...(updates.quotedValue !== undefined
        ? { quotedValue: Math.max(0, Number(updates.quotedValue)) }
        : {}),
      ...(updates.adminNotes !== undefined
        ? { adminNotes: clampStr(updates.adminNotes, VALIDATION_LIMITS.adminNotesMaxLength) }
        : {}),
      history: nextHistory,
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
    });
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_QUOTE',
      targetCollection: 'quotes',
      targetId: quote.id,
      summary: `Atualizou orçamento ${quote.protocol} para "${updates.status}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `quotes/${quote.id}`);
  }
}

export async function updateServiceOrderAdmin(
  order: ServiceOrder,
  updates: {
    status: ServiceOrder['status'];
    estimatedValue?: number;
    workPerformed?: string;
    technicianNotes?: string;
    imageUrls?: string[];
    noteText: string;
  },
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<void> {
  const nextHistory = [
    ...(order.history || []),
    {
      status: updates.status,
      note: clampStr(updates.noteText || `Etapa atualizada para ${updates.status}`, 400),
      actorName: actor.email,
      timestamp: new Date().toISOString(),
    },
  ];
  try {
    await updateDoc(doc(db, 'service_orders', order.id), {
      status: updates.status,
      ...(updates.estimatedValue !== undefined
        ? { estimatedValue: Math.max(0, Number(updates.estimatedValue)) }
        : {}),
      ...(updates.workPerformed !== undefined
        ? { workPerformed: clampStr(updates.workPerformed, 2000) }
        : {}),
      ...(updates.technicianNotes !== undefined
        ? { technicianNotes: clampStr(updates.technicianNotes, 1500) }
        : {}),
      ...(updates.imageUrls !== undefined ? { imageUrls: updates.imageUrls.slice(0, 10) } : {}),
      history: nextHistory,
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
    });
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_SERVICE_ORDER',
      targetCollection: 'service_orders',
      targetId: order.id,
      summary: `Atualizou OS ${order.protocol} para "${updates.status}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `service_orders/${order.id}`);
  }
}

export async function saveContentPostAdmin(
  post: Omit<ContentPost, 'createdAt' | 'updatedAt' | 'updatedBy'>,
  isNew: boolean,
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<void> {
  const payload = {
    id: post.id,
    title: clampStr(post.title, 160),
    category: post.category,
    summary: clampStr(post.summary, VALIDATION_LIMITS.summaryMaxLength),
    ...(post.body ? { body: clampStr(post.body, VALIDATION_LIMITS.bodyMaxLength) } : {}),
    ...(post.videoUrl ? { videoUrl: clampStr(post.videoUrl, VALIDATION_LIMITS.urlMaxLength) } : {}),
    ...(post.thumbnailUrl
      ? { thumbnailUrl: clampStr(post.thumbnailUrl, VALIDATION_LIMITS.urlMaxLength) }
      : {}),
    featured: Boolean(post.featured),
    active: Boolean(post.active),
    isDemo: Boolean(post.isDemo),
    updatedAt: serverTimestamp(),
    updatedBy: actor.uid,
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'content_posts', post.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'content_posts', post.id), payload);
    }
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: isNew ? 'CREATE_CONTENT_POST' : 'UPDATE_CONTENT_POST',
      targetCollection: 'content_posts',
      targetId: post.id,
      summary: `${isNew ? 'Publicou' : 'Atualizou'} conteúdo "${payload.title}"`,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `content_posts/${post.id}`,
    );
  }
}

export async function saveBannerAdmin(
  banner: Omit<Banner, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<void> {
  const payload = {
    id: banner.id,
    title: clampStr(banner.title, 160),
    ...(banner.subtitle ? { subtitle: clampStr(banner.subtitle, 400) } : {}),
    ...(banner.ctaLabel ? { ctaLabel: clampStr(banner.ctaLabel, 60) } : {}),
    ...(banner.ctaRoute ? { ctaRoute: clampStr(banner.ctaRoute, 200) } : {}),
    ...(banner.imageUrl ? { imageUrl: clampStr(banner.imageUrl, 1000) } : {}),
    active: Boolean(banner.active),
    sortOrder: Number(banner.sortOrder) || 1,
    isDemo: Boolean(banner.isDemo),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'banners', banner.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'banners', banner.id), payload);
    }
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: isNew ? 'CREATE_BANNER' : 'UPDATE_BANNER',
      targetCollection: 'banners',
      targetId: banner.id,
      summary: `${isNew ? 'Criou' : 'Atualizou'} banner "${payload.title}"`,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `banners/${banner.id}`,
    );
  }
}

export async function deleteContentPostAdmin(
  postId: string,
  postTitle: string,
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'content_posts', postId));
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'DELETE_CONTENT_POST',
      targetCollection: 'content_posts',
      targetId: postId,
      summary: `Removeu publicação "${postTitle}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `content_posts/${postId}`);
  }
}

export async function deleteBannerAdmin(
  bannerId: string,
  bannerTitle: string,
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<void> {
  try {
    await deleteDoc(doc(db, 'banners', bannerId));
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'DELETE_BANNER',
      targetCollection: 'banners',
      targetId: bannerId,
      summary: `Removeu banner "${bannerTitle}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `banners/${bannerId}`);
  }
}

export async function saveCategoryAdmin(
  category: { id: string; name: string; slug: string; order: number; active: boolean },
  isNew: boolean,
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<void> {
  const payload = {
    id: category.id,
    name: clampStr(category.name, 80),
    slug: clampStr(category.slug, 80),
    order: Number(category.order) || 1,
    active: Boolean(category.active),
    updatedAt: serverTimestamp(),
  };
  try {
    if (isNew) {
      await setDoc(doc(db, 'categories', category.id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'categories', category.id), payload);
    }
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: isNew ? 'CREATE_CATEGORY' : 'UPDATE_CATEGORY',
      targetCollection: 'categories',
      targetId: category.id,
      summary: `${isNew ? 'Criou' : 'Atualizou'} categoria "${payload.name}"`,
    });
  } catch (error) {
    handleFirestoreError(
      error,
      isNew ? OperationType.CREATE : OperationType.UPDATE,
      `categories/${category.id}`,
    );
  }
}

export async function saveUserRoleAdmin(
  targetUser: UserProfile,
  newRole: 'cliente' | 'funcionario' | 'administrador',
  permissions: string[],
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<void> {
  try {
    await setDoc(doc(db, 'roles', targetUser.uid), {
      uid: targetUser.uid,
      email: targetUser.email,
      role: newRole,
      permissions,
      updatedBy: actor.uid,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'users', targetUser.uid), {
      role: newRole,
      updatedAt: serverTimestamp(),
    });
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_USER_ROLE',
      targetCollection: 'roles',
      targetId: targetUser.uid,
      summary: `Alterou perfil de ${targetUser.email} para "${newRole}"`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `roles/${targetUser.uid}`);
  }
}

export async function saveSettingsAdmin(
  settings: Omit<StoreSettings, 'updatedAt' | 'updatedBy'>,
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<void> {
  try {
    await setDoc(doc(db, 'settings', 'public'), {
      ...settings,
      id: 'public',
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
    });
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_SETTINGS',
      targetCollection: 'settings',
      targetId: 'public',
      summary: 'Atualizou configurações institucionais da loja',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'settings/public');
  }
}

export async function seedInitialStructureAdmin(
  includeDemoProducts: boolean,
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' },
): Promise<void> {
  try {
    const batch = writeBatch(db);

    for (const cat of INITIAL_CATEGORIES) {
      batch.set(doc(db, 'categories', cat.id), {
        ...cat,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const brand of INITIAL_BRANDS) {
      batch.set(doc(db, 'brands', brand.id), {
        ...brand,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(doc(db, 'settings', 'public'), {
      ...DEFAULT_PUBLIC_SETTINGS,
      updatedAt: serverTimestamp(),
      updatedBy: actor.uid,
    });

    if (includeDemoProducts) {
      for (const prod of DEMO_PRODUCTS) {
        batch.set(doc(db, 'products', prod.id), {
          ...prod,
          isDemo: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: actor.uid,
        });
      }
      for (const banner of DEMO_BANNERS) {
        batch.set(doc(db, 'banners', banner.id), {
          ...banner,
          isDemo: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const post of DEMO_CONTENT_POSTS) {
        batch.set(doc(db, 'content_posts', post.id), {
          ...post,
          isDemo: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          updatedBy: actor.uid,
        });
      }
    }

    await batch.commit();

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'SEED_INITIAL_STRUCTURE',
      targetCollection: 'settings',
      targetId: 'public',
      summary: `Inicializou categorias, marcas e configurações${includeDemoProducts ? ' com itens de demonstração' : ''}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_initial_structure');
  }
}
