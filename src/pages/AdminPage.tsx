import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  ExternalLink,
  FileText,
  Film,
  FolderPlus,
  ImagePlus,
  Layers,
  Loader2,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  Send,
  Settings as SettingsIcon,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  Wrench,
} from 'lucide-react';
import { SmartCatalogWizard } from '@/src/components/admin/SmartCatalogWizard';
import { formatCurrencyBRL } from '@/src/components/ProductCard';
import {
  CONTENT_CATEGORIES,
  INITIAL_BRANDS,
  INITIAL_CATEGORIES,
  PART_ZONES,
  SERVICE_ORDER_STATUSES,
} from '@/src/config/store';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  createServiceOrder,
  deleteBannerAdmin,
  deleteContentPostAdmin,
  deleteProductAdmin,
  fetchAdminDashboardData,
  generateSafeId,
  saveBannerAdmin,
  saveCategoryAdmin,
  saveContentPostAdmin,
  saveProductAdmin,
  saveSettingsAdmin,
  saveUserRoleAdmin,
  seedInitialStructureAdmin,
  syncPendingShowroomProductsAdmin,
  updateQuoteAdmin,
  updateServiceOrderAdmin,
  type AdminDashboardBundle,
} from '@/src/services/firestoreService';
import { STAGED_CATALOG_PRODUCTS } from '@/src/services/pendingSmartCatalogDraft';
import { uploadValidatedImage } from '@/src/services/storageService';
import type {
  Banner,
  CommercialStatus,
  ContentCategory,
  ContentPost,
  PartZone,
  Product,
  ProductCondition,
  ProductVideo,
  Quote,
  QuoteStatus,
  ServiceOrder,
  ServiceOrderStatus,
  UserProfile,
  UserRole,
} from '@/src/types/domain';
import {
  DEFAULT_MAX_NO_INTEREST_INSTALLMENTS,
  DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS,
  DEFAULT_PRODUCT_PRICE_BRL,
  DEFAULT_PRODUCT_PRICE_CENTS,
  isProductShellPackCompatible,
  reaisToCents,
} from '@/src/utils/pricing';
import { buildWhatsAppUrl } from '@/src/utils/whatsapp';

type AdminTab =
  | 'dashboard'
  | 'cadastro_inteligente'
  | 'produtos'
  | 'orcamentos'
  | 'oficina'
  | 'conteudo'
  | 'clientes'
  | 'relatorios'
  | 'configuracoes';

const QUOTE_STATUSES: QuoteStatus[] = [
  'Recebido',
  'Em análise',
  'Respondido',
  'Aprovado',
  'Fechado',
  'Cancelado',
];

export function AdminPage() {
  const { firebaseUser, role, isStaff, isAdmin, loading: authLoading, signInWithGoogle } =
    useAuth();

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [bundle, setBundle] = useState<AdminDashboardBundle | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [publishingStage, setPublishingStage] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Product Form State
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodBrandId, setProdBrandId] = useState(INITIAL_BRANDS[0].id);
  const [prodModel, setProdModel] = useState('');
  const [prodCatId, setProdCatId] = useState(INITIAL_CATEGORIES[0].id);
  const [prodCondition, setProdCondition] = useState<ProductCondition>('Novo');
  const [prodYearKnown, setProdYearKnown] = useState(false);
  const [prodYear, setProdYear] = useState('');
  const [prodUsageMarks, setProdUsageMarks] = useState('');
  const [prodRare, setProdRare] = useState(false);
  const [prodPartZone, setProdPartZone] = useState<PartZone>('bumbo');
  const [prodDesc, setProdDesc] = useState('');
  const [prodSpecs, setProdSpecs] = useState('');
  const [prodPrice, setProdPrice] = useState(String(DEFAULT_PRODUCT_PRICE_BRL));
  const [prodPromoPrice, setProdPromoPrice] = useState('');
  const [prodShellPackPrice, setProdShellPackPrice] = useState('');
  const [prodSupportsShellPack, setProdSupportsShellPack] = useState(true);
  const [prodIsProvisional, setProdIsProvisional] = useState(true);
  const [prodMaxNoInterest, setProdMaxNoInterest] = useState(
    String(DEFAULT_MAX_NO_INTEREST_INSTALLMENTS),
  );
  const [prodMaxWithInterest, setProdMaxWithInterest] = useState(
    String(DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS),
  );
  const [prodInterestRate, setProdInterestRate] = useState('');
  const [prodPaymentConditions, setProdPaymentConditions] = useState('');
  const [prodCommercialStatus, setProdCommercialStatus] =
    useState<CommercialStatus>('Disponível');
  const [prodShowPrice, setProdShowPrice] = useState(true);
  const [prodStock, setProdStock] = useState('1');
  const [prodAvailable, setProdAvailable] = useState(true);
  const [prodActive, setProdActive] = useState(true);
  const [prodFeatured, setProdFeatured] = useState(false);
  const [prodImgUrl, setProdImgUrl] = useState('');
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [prodVideoUrl, setProdVideoUrl] = useState('');
  const [prodVideoTitle, setProdVideoTitle] = useState('Conheça esta bateria em detalhes');
  const [prodVideoPosterUrl, setProdVideoPosterUrl] = useState('');
  const [prodVideos, setProdVideos] = useState<ProductVideo[]>([]);
  const [prodEditingSource, setProdEditingSource] = useState<Product | null>(null);
  const [savingProd, setSavingProd] = useState(false);

  // New Category Form
  const [newCatName, setNewCatName] = useState('');

  // Quote Editor
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [quoteStatus, setQuoteStatus] = useState<QuoteStatus>('Em análise');
  const [quoteValue, setQuoteValue] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');

  // Service Order Editor & Manual Walk-in Creator
  const [selectedOS, setSelectedOS] = useState<ServiceOrder | null>(null);
  const [osStatus, setOsStatus] = useState<ServiceOrderStatus>('Em análise');
  const [osValue, setOsValue] = useState('');
  const [osWork, setOsWork] = useState('');
  const [osTechNotes, setOsTechNotes] = useState('');
  const [osNewImgUrl, setOsNewImgUrl] = useState('');
  const [showNewOsForm, setShowNewOsForm] = useState(false);
  const [newOsClientName, setNewOsClientName] = useState('');
  const [newOsClientPhone, setNewOsClientPhone] = useState('');
  const [newOsClientEmail, setNewOsClientEmail] = useState('');
  const [newOsInstrument, setNewOsInstrument] = useState('Caixa');
  const [newOsBrandModel, setNewOsBrandModel] = useState('');
  const [newOsProblem, setNewOsProblem] = useState('');
  const [newOsService, setNewOsService] = useState('');

  // Content & Banner Form
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState<ContentCategory>(CONTENT_CATEGORIES[0]);
  const [postSummary, setPostSummary] = useState('');
  const [postBody, setPostBody] = useState('');
  const [postVideoUrl, setPostVideoUrl] = useState('');
  const [postThumbUrl, setPostThumbUrl] = useState('');
  const [postFeatured, setPostFeatured] = useState(true);

  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerImg, setBannerImg] = useState('');

  // Selected Customer History
  const [inspectUser, setInspectUser] = useState<UserProfile | null>(null);

  // Settings Form
  const [cfgPhone, setCfgPhone] = useState('');
  const [cfgWhatsapp, setCfgWhatsapp] = useState('');
  const [cfgAddress, setCfgAddress] = useState('');
  const [cfgHours, setCfgHours] = useState('');
  const [cfgCommerce, setCfgCommerce] = useState(false);

  const actor = useMemo(() => {
    if (!firebaseUser) return null;
    return {
      uid: firebaseUser.uid,
      email: firebaseUser.email || 'staff@jmdrums.com',
      role: (role === 'administrador' ? 'administrador' : 'funcionario') as
        | 'administrador'
        | 'funcionario',
    };
  }, [firebaseUser, role]);

  const loadData = useCallback(async () => {
    if (!isStaff) return;
    setLoadingData(true);
    try {
      const res = await fetchAdminDashboardData();
      setBundle(res);
      setCfgPhone(res.settings.phone);
      setCfgWhatsapp(res.settings.whatsappNumber);
      setCfgAddress(res.settings.address);
      setCfgHours(res.settings.storeHours || '');
      setCfgCommerce(res.settings.transactionalCommerceEnabled);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Erro ao carregar dados administrativos.',
      );
    } finally {
      setLoadingData(false);
    }
  }, [isStaff]);

  useEffect(() => {
    if (isStaff) {
      loadData();
    }
  }, [isStaff, loadData]);

  if (authLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="h-64 rounded-xl bg-[#141418] border border-zinc-800 animate-pulse" />
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="p-8 rounded-xl border border-zinc-800 bg-[#141418] space-y-5 text-center">
          <ShieldAlert className="w-8 h-8 text-red-500 mx-auto" />
          <h1 className="font-display text-3xl font-bold text-white">
            Painel Administrativo JM Drums
          </h1>
          <p className="text-sm text-zinc-400">
            Área restrita a administradores e funcionários autorizados. Entre com sua conta Google corporativa para continuar.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full py-3 rounded-md bg-red-600 hover:bg-red-500 text-white text-sm font-semibold"
          >
            Entrar com Google
          </button>
        </div>
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="p-8 rounded-xl border border-zinc-800 bg-[#141418] space-y-4">
          <ShieldAlert className="w-8 h-8 text-amber-500" />
          <h1 className="font-display text-3xl font-bold text-white">
            Acesso restrito à equipe JM Drums
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Sua conta ({firebaseUser.email}) está autenticada com o perfil de cliente. Para acessar o painel administrativo, solicite ao administrador principal a atribuição do perfil de funcionário ou administrador na aba Clientes.
          </p>
        </div>
      </div>
    );
  }

  const categories = bundle?.categories?.length ? bundle.categories : INITIAL_CATEGORIES;
  const brands = bundle?.brands?.length ? bundle.brands : INITIAL_BRANDS;
  const products = bundle?.products ?? [];
  const firestoreProductIds = bundle?.firestoreProductIds ?? [];
  const firestoreIdSet = new Set(firestoreProductIds);
  const quotes = bundle?.quotes ?? [];
  const serviceOrders = bundle?.serviceOrders ?? [];
  const users = bundle?.users ?? [];
  const banners = bundle?.banners ?? [];
  const posts = bundle?.posts ?? [];
  const auditLogs = bundle?.auditLogs ?? [];

  const availableCount = products.filter((p) => p.available).length;
  const unavailableCount = products.filter((p) => !p.available).length;
  const ongoingOS = serviceOrders.filter(
    (os) => !['Finalizado', 'Disponível para retirada', 'Entregue', 'Cancelado'].includes(os.status),
  ).length;
  const finishedOS = serviceOrders.filter((os) =>
    ['Finalizado', 'Disponível para retirada', 'Entregue'].includes(os.status),
  ).length;

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 5000);
  };

  const pendingSyncStages = STAGED_CATALOG_PRODUCTS.filter(
    (s) => !firestoreIdSet.has(s.suggestedProductId),
  );

  const handleQuickPublishStage = async () => {
    if (!actor || publishingStage) return;
    setPublishingStage(true);
    try {
      const result = await syncPendingShowroomProductsAdmin({
        existingCategories: categories,
        existingBrands: brands,
        actor,
      });
      await loadData();
      showToast(
        result.createdCount > 0
          ? `${result.createdCount} instrumento(s) gravado(s) no Cloud Firestore com sucesso!`
          : 'Todos os instrumentos pré-cadastrados já estão sincronizados no Firestore.',
      );
    } catch (err) {
      setFeedback(
        err instanceof Error
          ? err.message
          : 'Erro ao gravar os instrumentos no Cloud Firestore.',
      );
    } finally {
      setPublishingStage(false);
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdEditingSource(null);
    setProdName('');
    setProdModel('');
    setProdCondition('Novo');
    setProdYearKnown(false);
    setProdYear('');
    setProdUsageMarks('');
    setProdRare(false);
    setProdPartZone('bumbo');
    setProdDesc('');
    setProdSpecs('');
    setProdPrice(String(DEFAULT_PRODUCT_PRICE_BRL));
    setProdPromoPrice('');
    setProdShellPackPrice('');
    setProdSupportsShellPack(true);
    setProdIsProvisional(true);
    setProdMaxNoInterest(String(DEFAULT_MAX_NO_INTEREST_INSTALLMENTS));
    setProdMaxWithInterest(String(DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS));
    setProdInterestRate('');
    setProdPaymentConditions('');
    setProdCommercialStatus('Disponível');
    setProdShowPrice(true);
    setProdStock('1');
    setProdAvailable(true);
    setProdActive(true);
    setProdFeatured(false);
    setProdImages([]);
    setProdImgUrl('');
    setProdVideos([]);
    setProdVideoUrl('');
    setProdVideoTitle('Conheça esta bateria em detalhes');
    setProdVideoPosterUrl('');
  };

  const startEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setProdEditingSource(p);
    setProdName(p.name);
    setProdBrandId(p.brandId);
    setProdModel(p.model);
    setProdCatId(p.categoryId);
    setProdCondition(p.condition);
    setProdYearKnown(p.yearKnown);
    setProdYear(p.year ? String(p.year) : '');
    setProdUsageMarks(p.usageMarks || '');
    setProdRare(p.isRareOrVintage);
    setProdPartZone(p.partZone);
    setProdDesc(p.description);
    setProdSpecs(p.specs || '');
    setProdPrice(String(p.completePrice ?? (p.price > 0 ? p.price : DEFAULT_PRODUCT_PRICE_BRL)));
    setProdPromoPrice(p.promotionalPrice ? String(p.promotionalPrice) : '');
    setProdShellPackPrice(p.shellPackPrice ? String(p.shellPackPrice) : '');
    setProdSupportsShellPack(isProductShellPackCompatible(p));
    setProdIsProvisional(Boolean(p.isProvisionalPrice));
    setProdMaxNoInterest(
      String(p.maxNoInterestInstallments ?? DEFAULT_MAX_NO_INTEREST_INSTALLMENTS),
    );
    setProdMaxWithInterest(
      String(p.maxWithInterestInstallments ?? DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS),
    );
    setProdInterestRate(p.interestRatePercent ? String(p.interestRatePercent) : '');
    setProdPaymentConditions(p.paymentConditions || '');
    setProdCommercialStatus(
      p.commercialStatus || (p.available ? 'Disponível' : 'Reservado'),
    );
    setProdShowPrice(p.showPrice ?? true);
    setProdStock(String(p.stockQty));
    setProdAvailable(p.available);
    setProdActive(p.active);
    setProdFeatured(p.featured);
    setProdImages(p.imageUrls || []);
    setProdVideos(p.videos || []);
  };

  const handleUploadProductPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const id = editingProductId || 'novo';
      const uploaded = await uploadValidatedImage(file, `products/${id}`);
      setProdImages((prev) => [...prev, uploaded.url]);
      showToast('Foto enviada ao Storage e vinculada ao produto.');
    } catch (err) {
      showToast(
        err instanceof Error
          ? err.message
          : 'Não foi possível enviar ao Storage. Você pode colar uma URL HTTPS de foto.',
      );
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor) return;
    setSavingProd(true);
    try {
      const brandObj = brands.find((b) => b.id === prodBrandId) || brands[0];
      const catObj = categories.find((c) => c.id === prodCatId) || categories[0];
      const id = editingProductId || generateSafeId('prod');
      const isNewInFirestore = !editingProductId || !firestoreIdSet.has(editingProductId);
      const promoNum = prodPromoPrice.trim() ? Number(prodPromoPrice) : undefined;
      const rawPriceNum = Number(prodPrice) || 0;
      const hasCustomPrice = rawPriceNum > 0;
      const basePriceNum = hasCustomPrice ? rawPriceNum : DEFAULT_PRODUCT_PRICE_BRL;
      const shellPackNum = prodShellPackPrice.trim() ? Number(prodShellPackPrice) : undefined;
      const interestRateNum = prodInterestRate.trim() ? Number(prodInterestRate) : undefined;
      const canShellPack =
        prodSupportsShellPack &&
        isProductShellPackCompatible({
          categoryName: catObj.name,
          subcategory: prodEditingSource?.subcategory,
          name: prodName,
          supportsShellPack: prodSupportsShellPack,
        });

      await saveProductAdmin(
        {
          id,
          name: prodName,
          brandId: brandObj.id,
          brandName: brandObj.name,
          model: prodModel,
          categoryId: catObj.id,
          categoryName: catObj.name,
          subcategory: prodEditingSource?.subcategory,
          condition: prodCondition,
          manufacturingPeriod: prodEditingSource?.manufacturingPeriod,
          yearKnown: prodYearKnown,
          year: prodYearKnown && prodYear ? Number(prodYear) : undefined,
          shellMaterial: prodEditingSource?.shellMaterial,
          componentMeasurements: prodEditingSource?.componentMeasurements,
          hardwareAndAccessories: prodEditingSource?.hardwareAndAccessories,
          finishAndColor: prodEditingSource?.finishAndColor,
          color: prodEditingSource?.color,
          conservationState: prodEditingSource?.conservationState,
          originality: prodEditingSource?.originality,
          importantNotes: prodEditingSource?.importantNotes,
          usageMarks: prodUsageMarks || undefined,
          isRareOrVintage: prodRare,
          partZone: prodPartZone,
          description: prodDesc,
          specs: prodSpecs || undefined,
          price: basePriceNum,
          priceCents: reaisToCents(basePriceNum),
          defaultPrice: DEFAULT_PRODUCT_PRICE_BRL,
          defaultPriceCents: DEFAULT_PRODUCT_PRICE_CENTS,
          completePrice: basePriceNum,
          completePriceCents: reaisToCents(basePriceNum),
          shellPackPrice:
            canShellPack && shellPackNum && shellPackNum > 0 ? shellPackNum : undefined,
          shellPackPriceCents:
            canShellPack && shellPackNum && shellPackNum > 0
              ? reaisToCents(shellPackNum)
              : undefined,
          promotionalPrice: promoNum && promoNum > 0 ? promoNum : undefined,
          promotionalPriceCents:
            promoNum && promoNum > 0 ? reaisToCents(promoNum) : undefined,
          paymentConditions: prodPaymentConditions.trim() || undefined,
          supportsShellPack: canShellPack,
          purchaseConfigurations: canShellPack ? ['complete', 'shell_pack'] : ['complete'],
          maxNoInterestInstallments:
            Number(prodMaxNoInterest) || DEFAULT_MAX_NO_INTEREST_INSTALLMENTS,
          maxWithInterestInstallments:
            Number(prodMaxWithInterest) || DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS,
          interestRatePercent:
            interestRateNum && interestRateNum > 0 ? interestRateNum : undefined,
          isProvisionalPrice: hasCustomPrice ? prodIsProvisional : true,
          commercialUpdatedAt: new Date().toISOString(),
          whatsappCompleteMessage: prodEditingSource?.whatsappCompleteMessage,
          whatsappShellPackMessage: prodEditingSource?.whatsappShellPackMessage,
          commercialStatus: prodCommercialStatus,
          showPrice: hasCustomPrice ? prodShowPrice : true,
          stockQty: Number(prodStock) || 0,
          available: prodCommercialStatus === 'Disponível' ? prodAvailable : false,
          publicationStatus: prodActive ? 'publicado' : 'rascunho',
          active: prodActive,
          featured: prodFeatured,
          isDemo: false,
          imageUrls: prodImages,
          imageMetadata: prodEditingSource?.imageMetadata,
          videos: prodVideos.length > 0 ? prodVideos : undefined,
          fieldProvenance: prodEditingSource?.fieldProvenance,
          updatedBy: actor.uid,
        },
        isNewInFirestore,
        actor,
      );
      resetProductForm();
      await loadData();
      showToast('Produto salvo e auditado no Firestore com sucesso.');
    } finally {
      setSavingProd(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    if (!actor || !isAdmin) return;
    await deleteProductAdmin(p.id, p.name, actor);
    await loadData();
    showToast('Produto removido do catálogo.');
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !newCatName.trim()) return;
    const slug = newCatName
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-');
    await saveCategoryAdmin(
      {
        id: `cat-${slug}`.slice(0, 60),
        name: newCatName.trim(),
        slug,
        order: categories.length + 1,
        active: true,
      },
      true,
      actor,
    );
    setNewCatName('');
    await loadData();
    showToast('Categoria adicionada.');
  };

  const handleUpdateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !selectedQuote) return;
    await updateQuoteAdmin(
      selectedQuote,
      {
        status: quoteStatus,
        quotedValue: quoteValue ? Number(quoteValue) : undefined,
        adminNotes: quoteNotes,
        noteText: `Status atualizado para ${quoteStatus}`,
      },
      actor,
    );
    setSelectedQuote(null);
    await loadData();
    showToast('Orçamento atualizado.');
  };

  const handleUpdateOS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !selectedOS) return;
    const nextImgs = osNewImgUrl.trim()
      ? [...(selectedOS.imageUrls || []), osNewImgUrl.trim()]
      : selectedOS.imageUrls;
    try {
      await updateServiceOrderAdmin(
        selectedOS,
        {
          status: osStatus,
          estimatedValue: osValue ? Number(osValue) : undefined,
          workPerformed: osWork,
          technicianNotes: osTechNotes,
          imageUrls: nextImgs,
          noteText: `Etapa atualizada para ${osStatus}`,
        },
        actor,
      );
      setSelectedOS(null);
      setOsNewImgUrl('');
      await loadData();
      showToast('Ordem de serviço atualizada.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao atualizar OS.');
    }
  };

  const handleCreateManualOS = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor) return;
    try {
      await createServiceOrder({
        userId: actor.uid,
        customerName: newOsClientName,
        customerPhone: newOsClientPhone,
        customerEmail: newOsClientEmail || actor.email,
        instrumentType: newOsInstrument,
        brandModel: newOsBrandModel || undefined,
        problemDescription: newOsProblem,
        desiredService: newOsService,
        imageUrls: [],
      });
      setShowNewOsForm(false);
      setNewOsClientName('');
      setNewOsClientPhone('');
      setNewOsClientEmail('');
      setNewOsBrandModel('');
      setNewOsProblem('');
      setNewOsService('');
      await loadData();
      showToast('Ordem de serviço criada na oficina.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Erro ao abrir ordem de serviço.');
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor) return;
    await saveContentPostAdmin(
      {
        id: generateSafeId('post'),
        title: postTitle,
        category: postCategory,
        summary: postSummary,
        body: postBody || undefined,
        videoUrl: postVideoUrl || undefined,
        thumbnailUrl: postThumbUrl || undefined,
        featured: postFeatured,
        active: true,
        isDemo: false,
      },
      true,
      actor,
    );
    setPostTitle('');
    setPostSummary('');
    setPostBody('');
    setPostVideoUrl('');
    setPostThumbUrl('');
    await loadData();
    showToast('Publicação cadastrada.');
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor) return;
    await saveBannerAdmin(
      {
        id: generateSafeId('ban'),
        title: bannerTitle,
        subtitle: bannerSubtitle || undefined,
        ctaLabel: 'Explorar Catálogo',
        ctaRoute: '/catalogo',
        imageUrl: bannerImg || undefined,
        active: true,
        sortOrder: banners.length + 1,
        isDemo: false,
      },
      true,
      actor,
    );
    setBannerTitle('');
    setBannerSubtitle('');
    setBannerImg('');
    await loadData();
    showToast('Banner salvo.');
  };

  const handleRoleChange = async (u: UserProfile, newRole: UserRole) => {
    if (!actor || !isAdmin) return;
    await saveUserRoleAdmin(u, newRole, [newRole], actor);
    await loadData();
    showToast(`Permissão de ${u.email} atualizada para ${newRole}.`);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actor || !isAdmin || !bundle) return;
    await saveSettingsAdmin(
      {
        id: 'public',
        companyName: bundle.settings.companyName,
        tradeName: bundle.settings.tradeName,
        phone: cfgPhone,
        whatsappNumber: cfgWhatsapp,
        address: cfgAddress,
        instagramUrl: bundle.settings.instagramUrl,
        storeHours: cfgHours,
        transactionalCommerceEnabled: cfgCommerce,
      },
      actor,
    );
    await loadData();
    showToast('Configurações da loja atualizadas.');
  };

  const handleSeedStructure = async (includeDemo: boolean) => {
    if (!actor || !isAdmin) return;
    await seedInitialStructureAdmin(includeDemo, actor);
    await loadData();
    showToast(
      includeDemo
        ? 'Estrutura inicial + registros de demonstração gravados no Firestore.'
        : 'Categorias, marcas e configurações iniciais gravadas no Firestore.',
    );
  };

  const mostViewedProducts = [...products]
    .sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0))
    .slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-5">
        <div>
          <p className="text-xs font-mono text-red-400">
            Administração JM Drums ABC · Perfil: {role}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Painel Administrativo
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={() => setTab('cadastro_inteligente')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-red-600 hover:bg-red-500 text-xs font-semibold text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            Novo produto
          </button>
          <button
            type="button"
            onClick={loadData}
            disabled={loadingData}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-zinc-800 bg-[#141418] hover:bg-zinc-900 text-xs font-medium text-zinc-200"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            Atualizar dados
          </button>
        </div>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-md border border-emerald-800 bg-emerald-950/40 text-xs text-emerald-300">
          {feedback}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-zinc-800 pb-3">
        {(
          [
            { id: 'dashboard', label: 'Dashboard', icon: Layers },
            { id: 'cadastro_inteligente', label: 'Cadastro Inteligente', icon: Sparkles },
            { id: 'produtos', label: 'Produtos', icon: Package },
            { id: 'orcamentos', label: 'Orçamentos', icon: FileText },
            { id: 'oficina', label: 'Oficina', icon: Wrench },
            { id: 'conteudo', label: 'Conteúdo', icon: FolderPlus },
            { id: 'clientes', label: 'Clientes', icon: Users },
            { id: 'relatorios', label: 'Relatórios', icon: BarChart3 },
            { id: 'configuracoes', label: 'Configurações', icon: SettingsIcon },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'bg-red-600 text-white'
                  : 'bg-[#141418] text-zinc-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB: CADASTRO INTELIGENTE */}
      {tab === 'cadastro_inteligente' && actor && firebaseUser && (
        <SmartCatalogWizard
          categories={categories}
          brands={brands}
          existingProducts={products}
          firestoreProductIds={firestoreProductIds}
          actor={actor}
          getIdToken={() => firebaseUser.getIdToken()}
          onSaved={async (msg) => {
            await loadData();
            showToast(msg);
          }}
        />
      )}

      {/* TAB: DASHBOARD */}
      {tab === 'dashboard' && (
        <div className="space-y-8">
          {pendingSyncStages.length > 0 ? (
            <div className="p-5 rounded-xl border border-amber-700/70 bg-amber-950/25 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-mono text-amber-300">
                  Catálogo JM Drums · {pendingSyncStages.length} instrumento(s) aguardando gravação no Cloud Firestore
                </p>
                <p className="text-sm font-semibold text-white">
                  {pendingSyncStages.map((s) => s.analysis.name).join(' · ')}
                </p>
                <p className="text-xs text-zinc-300">
                  Já visíveis no catálogo da loja. Clique para gravar os registros editáveis diretamente no Firestore ou revise no Cadastro Inteligente.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  {pendingSyncStages.map((s) => (
                    <Link
                      key={s.suggestedProductId}
                      to={`/produto/${s.suggestedProductId}`}
                      className="inline-flex items-center gap-1.5 text-xs text-emerald-300 hover:text-emerald-200 underline underline-offset-2"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Ver {s.analysis.brandName} {s.analysis.model}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleQuickPublishStage}
                  disabled={publishingStage}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold"
                >
                  {publishingStage ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {publishingStage ? 'Gravando no Firestore...' : 'Gravar no Firestore'}
                </button>
                <button
                  type="button"
                  onClick={() => setTab('cadastro_inteligente')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-zinc-700 bg-[#141418] hover:bg-zinc-800 text-zinc-200 text-xs font-semibold"
                >
                  <Sparkles className="w-4 h-4 text-red-400" />
                  Conferir e editar
                </button>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl border border-emerald-800/70 bg-emerald-950/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-xs font-mono text-emerald-300">
                  Catálogo sincronizado no Cloud Firestore
                </p>
                <p className="text-sm font-semibold text-white">
                  Pearl Vision &amp; Odery inRock gravadas e ativas no catálogo oficial
                </p>
              </div>
              <Link
                to="/produto/prod-pearl-vision-azul-birch"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Abrir Pearl Vision
              </Link>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { label: 'Total produtos', value: products.length },
              { label: 'Disponíveis', value: availableCount },
              { label: 'Indisponíveis', value: unavailableCount },
              { label: 'Orçamentos', value: quotes.length },
              { label: 'OS em andamento', value: ongoingOS },
              { label: 'OS finalizadas', value: finishedOS },
              { label: 'Clientes', value: users.length },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-4 rounded-lg border border-zinc-800 bg-[#141418] space-y-1"
              >
                <p className="text-[11px] text-zinc-400">{stat.label}</p>
                <p className="font-mono text-2xl font-bold text-white tabular-nums">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {isAdmin && (
            <div className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4">
              <h2 className="font-display text-2xl font-bold text-white">
                Inicialização do Banco de Dados
              </h2>
              <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
                Crie ou sincronize as 12 categorias iniciais, marcas (Tama, Mapex, Pearl, Pinguim, Orion) e configurações da loja no Cloud Firestore.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleSeedStructure(false)}
                  className="px-4 py-2.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold"
                >
                  Gravar apenas categorias, marcas e loja
                </button>
                <button
                  type="button"
                  onClick={() => handleSeedStructure(true)}
                  className="px-4 py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
                >
                  Gravar estrutura + itens de demonstração
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: PRODUTOS */}
      {tab === 'produtos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveProduct}
            className="lg:col-span-5 p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-white">
                {editingProductId ? 'Editar Produto' : 'Novo Produto'}
              </h2>
              {editingProductId && (
                <button
                  type="button"
                  onClick={resetProductForm}
                  className="text-xs text-zinc-400 hover:text-white"
                >
                  Cancelar edição
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">Nome do produto</label>
              <input
                type="text"
                required
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Marca</label>
                <select
                  value={prodBrandId}
                  onChange={(e) => setProdBrandId(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Modelo</label>
                <input
                  type="text"
                  required
                  value={prodModel}
                  onChange={(e) => setProdModel(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Categoria</label>
                <select
                  value={prodCatId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setProdCatId(nextId);
                    const nextCat = categories.find((c) => c.id === nextId);
                    if (nextCat) {
                      const compatible = isProductShellPackCompatible({
                        categoryName: nextCat.name,
                      });
                      setProdSupportsShellPack(compatible);
                      if (!compatible) {
                        setProdShellPackPrice('');
                      }
                    }
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Condição</label>
                <select
                  value={prodCondition}
                  onChange={(e) => setProdCondition(e.target.value as ProductCondition)}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                >
                  <option value="Novo">Novo</option>
                  <option value="Seminovo">Seminovo</option>
                  <option value="Vintage">Vintage</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Zona (Explorador)</label>
                <select
                  value={prodPartZone}
                  onChange={(e) => setProdPartZone(e.target.value as PartZone)}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                >
                  {PART_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Estoque (qtd)</label>
                <input
                  type="number"
                  min={0}
                  value={prodStock}
                  onChange={(e) => setProdStock(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Preço à vista (vazio/0 = R$ 3.000,00)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={prodPrice}
                  onChange={(e) => {
                    const val = e.target.value;
                    setProdPrice(val);
                    const num = Number(val);
                    if (num > 0 && num !== DEFAULT_PRODUCT_PRICE_BRL) {
                      setProdIsProvisional(false);
                    }
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Preço promocional (opcional)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={prodPromoPrice}
                  onChange={(e) => setProdPromoPrice(e.target.value)}
                  placeholder="Opcional"
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-300">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={prodIsProvisional}
                  onChange={(e) => setProdIsProvisional(e.target.checked)}
                />
                Preço provisório (valor padrão de referência)
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Status comercial</label>
                <select
                  value={prodCommercialStatus}
                  onChange={(e) => {
                    const nextStatus = e.target.value as CommercialStatus;
                    setProdCommercialStatus(nextStatus);
                    setProdAvailable(nextStatus === 'Disponível');
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                >
                  <option value="Disponível">Disponível</option>
                  <option value="Reservado">Reservado</option>
                  <option value="Vendido">Vendido</option>
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={prodShowPrice}
                    onChange={(e) => setProdShowPrice(e.target.checked)}
                  />
                  Exibir preço ao cliente
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Condições de pagamento (opcional)
              </label>
              <input
                type="text"
                value={prodPaymentConditions}
                onChange={(e) => setProdPaymentConditions(e.target.value)}
                placeholder="Ex: À vista ou em até 3x sem juros · 10x com juros"
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
            </div>

            <div className="p-3 rounded-lg border border-zinc-800 bg-zinc-950/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  Configurações e Parcelamento
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={prodSupportsShellPack}
                    onChange={(e) => setProdSupportsShellPack(e.target.checked)}
                  />
                  Opção Shell Pack (baterias)
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Valor Shell Pack (opcional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    disabled={!prodSupportsShellPack}
                    value={prodShellPackPrice}
                    onChange={(e) => setProdShellPackPrice(e.target.value)}
                    placeholder="Vazio = sob consulta"
                    className="w-full px-3 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white tabular-nums disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Juros mensal % (opcional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    step="0.01"
                    value={prodInterestRate}
                    onChange={(e) => setProdInterestRate(e.target.value)}
                    placeholder="Vazio = não simular"
                    className="w-full px-3 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Máx. parcelas sem juros
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={prodMaxNoInterest}
                    onChange={(e) => setProdMaxNoInterest(e.target.value)}
                    className="w-full px-3 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Máx. parcelas com juros
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={36}
                    value={prodMaxWithInterest}
                    onChange={(e) => setProdMaxWithInterest(e.target.value)}
                    className="w-full px-3 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={prodYearKnown}
                  onChange={(e) => setProdYearKnown(e.target.checked)}
                />
                Ano conhecido
              </label>
              {prodYearKnown && (
                <input
                  type="number"
                  min={1920}
                  max={2035}
                  placeholder="Ano (ex: 1978)"
                  value={prodYear}
                  onChange={(e) => setProdYear(e.target.value)}
                  className="px-3 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white tabular-nums"
                />
              )}
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Descrição detalhada
              </label>
              <textarea
                required
                rows={3}
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Especificações técnicas
              </label>
              <textarea
                rows={2}
                value={prodSpecs}
                onChange={(e) => setProdSpecs(e.target.value)}
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1">
                Marcas de uso / observações (seminovos e vintage)
              </label>
              <input
                type="text"
                value={prodUsageMarks}
                onChange={(e) => setProdUsageMarks(e.target.value)}
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs text-zinc-400">Fotografias do produto</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={prodImgUrl}
                  onChange={(e) => setProdImgUrl(e.target.value)}
                  placeholder="Cole URL da foto ou envie arquivo"
                  className="flex-1 px-3 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (prodImgUrl.trim()) {
                      setProdImages((prev) => [...prev, prodImgUrl.trim()]);
                      setProdImgUrl('');
                    }
                  }}
                  className="px-3 py-1.5 rounded bg-zinc-800 text-xs text-white"
                >
                  Adicionar URL
                </button>
              </div>
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded border border-zinc-700 text-xs text-zinc-300 cursor-pointer hover:bg-zinc-900">
                <ImagePlus className="w-3.5 h-3.5 text-red-500" />
                Upload JPG/PNG/WEBP
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUploadProductPhoto}
                  className="hidden"
                />
              </label>
              {prodImages.length > 0 && (
                <p className="text-[11px] text-zinc-400 tabular-nums">
                  {prodImages.length} imagem(ns) vinculada(s)
                </p>
              )}
            </div>

            <div className="space-y-2 pt-1 border-t border-zinc-800/80">
              <label className="flex items-center gap-1.5 text-xs text-zinc-400">
                <Film className="w-3.5 h-3.5 text-cyan-400" />
                Vídeos do produto (opcional · MP4)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={prodVideoTitle}
                  onChange={(e) => setProdVideoTitle(e.target.value)}
                  placeholder="Título do vídeo (ex.: Conheça esta bateria em detalhes)"
                  className="px-3 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
                <input
                  type="text"
                  value={prodVideoPosterUrl}
                  onChange={(e) => setProdVideoPosterUrl(e.target.value)}
                  placeholder="URL da imagem de pré-visualização (opcional)"
                  className="px-3 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={prodVideoUrl}
                  onChange={(e) => setProdVideoUrl(e.target.value)}
                  placeholder="URL do vídeo MP4 (ex.: /assets/aistudio/...mp4 ou https://...)"
                  className="flex-1 px-3 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!prodVideoUrl.trim()) return;
                    setProdVideos((prev) => [
                      ...prev,
                      {
                        id: generateSafeId('video'),
                        url: prodVideoUrl.trim(),
                        title: prodVideoTitle.trim() || 'Conheça este instrumento em detalhes',
                        posterUrl: prodVideoPosterUrl.trim() || undefined,
                        mimeType: 'video/mp4',
                        sortOrder: prev.length,
                        positionInGallery: 1 + prev.length,
                        autoplayWhenVisible: true,
                        mutedByDefault: true,
                        loop: true,
                      },
                    ]);
                    setProdVideoUrl('');
                    setProdVideoPosterUrl('');
                  }}
                  className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-white"
                >
                  Adicionar vídeo
                </button>
              </div>
              {prodVideos.length > 0 && (
                <div className="space-y-1.5">
                  {prodVideos.map((vid, idx) => (
                    <div
                      key={`${vid.url}-${idx}`}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-[11px] text-zinc-300"
                    >
                      <span className="truncate">
                        {vid.title} · <span className="text-zinc-500">{vid.url}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setProdVideos((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-red-400 hover:text-red-300 shrink-0"
                        title="Remover vídeo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-zinc-300 pt-1">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={prodAvailable}
                  onChange={(e) => setProdAvailable(e.target.checked)}
                />
                Disponível
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={prodActive}
                  onChange={(e) => setProdActive(e.target.checked)}
                />
                Ativo no site
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={prodFeatured}
                  onChange={(e) => setProdFeatured(e.target.checked)}
                />
                Destaque
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={prodRare}
                  onChange={(e) => setProdRare(e.target.checked)}
                />
                Peça rara / vintage
              </label>
            </div>

            <button
              type="submit"
              disabled={savingProd}
              className="w-full py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-sm font-semibold"
            >
              {savingProd ? 'Salvando...' : editingProductId ? 'Atualizar Produto' : 'Cadastrar Produto'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-6">
            {/* Categories Quick Manager */}
            {isAdmin && (
              <form
                onSubmit={handleAddCategory}
                className="p-4 rounded-xl border border-zinc-800 bg-[#141418] flex flex-wrap items-center gap-3"
              >
                <span className="text-xs font-semibold text-zinc-300">Nova categoria:</span>
                <input
                  type="text"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Nome da categoria"
                  className="flex-1 min-w-[180px] px-3 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-white font-medium"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar
                </button>
              </form>
            )}

            {/* Product List */}
            <div className="rounded-xl border border-zinc-800 bg-[#141418] overflow-hidden">
              <div className="px-4 py-3 border-b border-zinc-800 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  Produtos Cadastrados ({products.length})
                </h3>
              </div>
              <div className="divide-y divide-zinc-800/80">
                {products.length === 0 ? (
                  <p className="p-6 text-xs text-zinc-400">
                    Nenhum produto real cadastrado no Firestore ainda.
                  </p>
                ) : (
                  products.map((p) => (
                    <div
                      key={p.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-900/40"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-white">
                            {p.name} {p.isDemo ? '(Demo)' : ''}
                          </p>
                          {!firestoreIdSet.has(p.id) && !p.isDemo && (
                            <span className="px-2 py-0.5 rounded bg-sky-950/60 border border-sky-800/70 text-[10px] font-mono text-sky-300">
                              Catálogo · clique Editar/Gravar p/ Firestore
                            </span>
                          )}
                          {(!p.active || p.publicationStatus === 'rascunho' || p.publicationStatus === 'revisao') && (
                            <span className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800/70 text-[10px] font-mono text-amber-300">
                              {p.publicationStatus === 'revisao' ? 'Em revisão' : 'Rascunho (oculto)'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400">
                          {p.brandName} · {p.categoryName} · {p.condition} ·{' '}
                          <span
                            className={
                              p.commercialStatus === 'Reservado'
                                ? 'text-amber-400'
                                : p.commercialStatus === 'Vendido' || !p.available
                                  ? 'text-zinc-500'
                                  : 'text-emerald-400'
                            }
                          >
                            {p.commercialStatus
                              ? `${p.commercialStatus} (${p.stockQty})`
                              : p.available
                                ? `Disponível (${p.stockQty})`
                                : 'Indisponível'}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-xs text-zinc-200 tabular-nums mr-2">
                          {formatCurrencyBRL(
                            p.promotionalPrice && p.promotionalPrice > 0
                              ? p.promotionalPrice
                              : p.price > 0
                                ? p.price
                                : DEFAULT_PRODUCT_PRICE_BRL,
                          )}
                          {p.isProvisionalPrice ? ' (Provisório)' : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => startEditProduct(p)}
                          className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-white"
                        >
                          Editar
                        </button>
                        {isAdmin && firestoreIdSet.has(p.id) && (
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(p)}
                            aria-label={`Excluir ${p.name}`}
                            className="p-1.5 rounded border border-zinc-800 text-red-400 hover:bg-red-950/40"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: ORÇAMENTOS */}
      {tab === 'orcamentos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 rounded-xl border border-zinc-800 bg-[#141418] divide-y divide-zinc-800">
            {quotes.length === 0 ? (
              <p className="p-6 text-xs text-zinc-400">Nenhum orçamento recebido ainda.</p>
            ) : (
              quotes.map((q) => (
                <div
                  key={q.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <p className="font-mono text-xs text-zinc-400 tabular-nums">
                      {q.protocol} · {q.status}
                    </p>
                    <p className="text-sm font-semibold text-white">{q.subject}</p>
                    <p className="text-xs text-zinc-400">
                      {q.customerName} · {q.customerPhone}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={buildWhatsAppUrl({
                        context: 'quote_reply',
                        protocol: q.protocol,
                        productName: q.productName || q.subject,
                        targetPhone: q.customerPhone,
                        customNote: q.adminNotes,
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedQuote(q);
                        setQuoteStatus(q.status);
                        setQuoteValue(q.quotedValue ? String(q.quotedValue) : '');
                        setQuoteNotes(q.adminNotes || '');
                      }}
                      className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-white"
                    >
                      Gerenciar
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-5">
            {selectedQuote ? (
              <form
                onSubmit={handleUpdateQuote}
                className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4"
              >
                <h2 className="font-display text-2xl font-bold text-white">
                  Orçamento {selectedQuote.protocol}
                </h2>
                <p className="text-xs text-zinc-300">{selectedQuote.message}</p>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Status</label>
                  <select
                    value={quoteStatus}
                    onChange={(e) => setQuoteStatus(e.target.value as QuoteStatus)}
                    className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                  >
                    {QUOTE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Valor proposto (R$)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={quoteValue}
                    onChange={(e) => setQuoteValue(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Observações / Resposta</label>
                  <textarea
                    rows={3}
                    value={quoteNotes}
                    onChange={(e) => setQuoteNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-sm font-semibold"
                >
                  Salvar resposta do orçamento
                </button>
              </form>
            ) : (
              <div className="p-6 rounded-xl border border-zinc-800 bg-[#141418] text-xs text-zinc-400">
                Selecione uma solicitação ao lado para atualizar status, valor ou responder pelo WhatsApp.
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: OFICINA */}
      {/* TAB: OFICINA */}
      {tab === 'oficina' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-white">
              Ordens de Serviço ({serviceOrders.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowNewOsForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              {showNewOsForm ? 'Fechar formulário de balcão' : 'Nova OS Manual (Balcão)'}
            </button>
          </div>

          {showNewOsForm && (
            <form
              onSubmit={handleCreateManualOS}
              className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4"
            >
              <h3 className="font-display text-xl font-bold text-white">
                Registrar Entrada Presencial na Oficina
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  required
                  value={newOsClientName}
                  onChange={(e) => setNewOsClientName(e.target.value)}
                  placeholder="Nome do cliente"
                  className="px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
                <input
                  type="tel"
                  required
                  value={newOsClientPhone}
                  onChange={(e) => setNewOsClientPhone(e.target.value)}
                  placeholder="WhatsApp (11) ..."
                  className="px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
                <input
                  type="email"
                  value={newOsClientEmail}
                  onChange={(e) => setNewOsClientEmail(e.target.value)}
                  placeholder="E-mail do cliente (opcional)"
                  className="px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={newOsInstrument}
                  onChange={(e) => setNewOsInstrument(e.target.value)}
                  placeholder="Tipo de instrumento (Ex: Caixa, Pedal, Bateria)"
                  className="px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
                <input
                  type="text"
                  value={newOsBrandModel}
                  onChange={(e) => setNewOsBrandModel(e.target.value)}
                  placeholder="Marca / Modelo"
                  className="px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <textarea
                  required
                  rows={2}
                  value={newOsProblem}
                  onChange={(e) => setNewOsProblem(e.target.value)}
                  placeholder="Problema relatado"
                  className="px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
                <textarea
                  required
                  rows={2}
                  value={newOsService}
                  onChange={(e) => setNewOsService(e.target.value)}
                  placeholder="Serviço solicitado"
                  className="px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold"
              >
                Abrir Ordem de Serviço
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 rounded-xl border border-zinc-800 bg-[#141418] divide-y divide-zinc-800">
              {serviceOrders.length === 0 ? (
                <p className="p-6 text-xs text-zinc-400">Nenhuma ordem de serviço registrada.</p>
              ) : (
                serviceOrders.map((os) => (
                  <div
                    key={os.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="font-mono text-xs text-zinc-400 tabular-nums">
                        {os.protocol} · <span className="text-red-400">{os.status}</span>
                      </p>
                      <p className="text-sm font-semibold text-white">
                        {os.instrumentType} {os.brandModel ? `· ${os.brandModel}` : ''}
                      </p>
                      <p className="text-xs text-zinc-400">
                        {os.customerName} · {os.customerPhone}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOS(os);
                        setOsStatus(os.status);
                        setOsValue(os.estimatedValue ? String(os.estimatedValue) : '');
                        setOsWork(os.workPerformed || '');
                        setOsTechNotes(os.technicianNotes || '');
                      }}
                      className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-white self-start sm:self-center"
                    >
                      Atualizar OS
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-5">
              {selectedOS ? (
                <form
                  onSubmit={handleUpdateOS}
                  className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4"
                >
                  <h2 className="font-display text-2xl font-bold text-white">
                    OS {selectedOS.protocol}
                  </h2>
                  <p className="text-xs text-zinc-300">
                    <strong>Problema:</strong> {selectedOS.problemDescription}
                  </p>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Etapa da Oficina</label>
                    <select
                      value={osStatus}
                      onChange={(e) => setOsStatus(e.target.value as ServiceOrderStatus)}
                      className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                    >
                      {SERVICE_ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Valor do serviço (R$)</label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={osValue}
                      onChange={(e) => setOsValue(e.target.value)}
                      className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Serviços realizados</label>
                    <textarea
                      rows={3}
                      value={osWork}
                      onChange={(e) => setOsWork(e.target.value)}
                      className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Notas técnicas</label>
                    <textarea
                      rows={2}
                      value={osTechNotes}
                      onChange={(e) => setOsTechNotes(e.target.value)}
                      className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">
                      Anexar URL de foto da manutenção
                    </label>
                    <input
                      type="url"
                      value={osNewImgUrl}
                      onChange={(e) => setOsNewImgUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-sm font-semibold"
                  >
                    Salvar atualização da OS
                  </button>
                </form>
              ) : (
                <div className="p-6 rounded-xl border border-zinc-800 bg-[#141418] text-xs text-zinc-400">
                  Selecione uma ordem de serviço para atualizar etapa, valores e histórico técnico.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: CONTEÚDO */}
      {tab === 'conteudo' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          <form
            onSubmit={handleCreatePost}
            className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4"
          >
            <h2 className="font-display text-2xl font-bold text-white">
              Publicar Vídeo ou Artigo Técnico
            </h2>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Título</label>
              <input
                type="text"
                required
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Categoria</label>
              <select
                value={postCategory}
                onChange={(e) => setPostCategory(e.target.value as ContentCategory)}
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
              >
                {CONTENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Resumo</label>
              <textarea
                required
                rows={2}
                value={postSummary}
                onChange={(e) => setPostSummary(e.target.value)}
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Link de vídeo autorizado (YouTube/Vimeo HTTPS)</label>
              <input
                type="url"
                value={postVideoUrl}
                onChange={(e) => setPostVideoUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">URL da miniatura (opcional)</label>
              <input
                type="url"
                value={postThumbUrl}
                onChange={(e) => setPostThumbUrl(e.target.value)}
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Texto completo</label>
              <textarea
                rows={3}
                value={postBody}
                onChange={(e) => setPostBody(e.target.value)}
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
              <input
                type="checkbox"
                checked={postFeatured}
                onChange={(e) => setPostFeatured(e.target.checked)}
              />
              Destacar na página inicial
            </label>
            <button
              type="submit"
              className="w-full py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-sm font-semibold"
            >
              Publicar conteúdo
            </button>
          </form>

          <div className="space-y-6">
            <form
              onSubmit={handleCreateBanner}
              className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4"
            >
              <h2 className="font-display text-2xl font-bold text-white">
                Gerenciar Banner Principal
              </h2>
              <input
                type="text"
                required
                value={bannerTitle}
                onChange={(e) => setBannerTitle(e.target.value)}
                placeholder="Título do banner"
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
              />
              <input
                type="text"
                value={bannerSubtitle}
                onChange={(e) => setBannerSubtitle(e.target.value)}
                placeholder="Subtítulo"
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
              />
              <input
                type="url"
                value={bannerImg}
                onChange={(e) => setBannerImg(e.target.value)}
                placeholder="URL da imagem do banner (HTTPS)"
                className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-md bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold"
              >
                Salvar banner
              </button>
            </form>

            <div className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4">
              <h3 className="text-sm font-semibold text-white">
                Publicações ({posts.length}) · Banners ({banners.length})
              </h3>
              <ul className="space-y-2 text-xs text-zinc-300">
                {posts.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 border-b border-zinc-800/70 pb-2"
                  >
                    <div>
                      <strong>{p.title}</strong> — <span className="text-zinc-500">{p.category}</span>
                    </div>
                    {isAdmin && actor && (
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteContentPostAdmin(p.id, p.title, actor);
                          await loadData();
                          showToast('Publicação removida.');
                        }}
                        aria-label={`Remover ${p.title}`}
                        className="p-1 text-red-400 hover:text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>

              {banners.length > 0 && (
                <div className="pt-2 space-y-2">
                  <h4 className="text-xs font-semibold text-zinc-400">Banners cadastrados</h4>
                  <ul className="space-y-1.5 text-xs text-zinc-300">
                    {banners.map((b) => (
                      <li
                        key={b.id}
                        className="flex items-center justify-between gap-2 border-b border-zinc-800/50 pb-1.5"
                      >
                        <span>{b.title}</span>
                        {isAdmin && actor && (
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteBannerAdmin(b.id, b.title, actor);
                              await loadData();
                              showToast('Banner removido.');
                            }}
                            aria-label={`Remover banner ${b.title}`}
                            className="p-1 text-red-400 hover:text-red-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: CLIENTES */}
      {tab === 'clientes' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 rounded-xl border border-zinc-800 bg-[#141418] divide-y divide-zinc-800">
            {users.length === 0 ? (
              <p className="p-6 text-xs text-zinc-400">Nenhum cliente cadastrado ainda.</p>
            ) : (
              users.map((u) => (
                <div
                  key={u.uid}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{u.displayName}</p>
                    <p className="text-xs text-zinc-400">
                      {u.email} {u.phone ? `· ${u.phone}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setInspectUser(u)}
                      className="px-3 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-200"
                    >
                      Histórico
                    </button>
                    {isAdmin && (
                      <select
                        aria-label={`Permissão de ${u.email}`}
                        value={u.role}
                        onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                        className="px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                      >
                        <option value="cliente">cliente</option>
                        <option value="funcionario">funcionario</option>
                        <option value="administrador">administrador</option>
                      </select>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="lg:col-span-5 p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-3">
            {inspectUser ? (
              <>
                <h2 className="font-display text-2xl font-bold text-white">
                  Histórico de {inspectUser.displayName}
                </h2>
                <p className="text-xs text-zinc-400">
                  Orçamentos: {quotes.filter((q) => q.userId === inspectUser.uid).length} · Ordens de Serviço:{' '}
                  {serviceOrders.filter((o) => o.userId === inspectUser.uid).length}
                </p>
              </>
            ) : (
              <p className="text-xs text-zinc-400">
                Selecione um cliente para consultar seu histórico de orçamentos e serviços ou gerenciar permissões.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB: RELATÓRIOS & AUDITORIA */}
      {tab === 'relatorios' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">
              Produtos Mais Consultados
            </h2>
            {mostViewedProducts.length === 0 ? (
              <p className="text-xs text-zinc-400">Sem consultas registradas ainda.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {mostViewedProducts.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between border-b border-zinc-800/70 pb-2"
                  >
                    <span className="text-zinc-200">{p.name}</span>
                    <span className="font-mono text-zinc-400 tabular-nums">
                      {p.viewsCount || 0} visualizações
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">
              Registro de Auditoria Administrativa
            </h2>
            {auditLogs.length === 0 ? (
              <p className="text-xs text-zinc-400">Nenhuma alteração registrada ainda.</p>
            ) : (
              <ul className="space-y-2 text-xs max-h-80 overflow-y-auto">
                {auditLogs.slice(0, 20).map((log) => (
                  <li key={log.id} className="border-b border-zinc-800/70 pb-2 space-y-0.5">
                    <p className="text-zinc-200">{log.summary}</p>
                    <p className="font-mono text-[11px] text-zinc-500">
                      {log.actorEmail} ({log.actorRole}) · {log.action}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* TAB: CONFIGURAÇÕES */}
      {tab === 'configuracoes' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-xl p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4"
        >
          <h2 className="font-display text-2xl font-bold text-white">
            Configurações da JM Drums ABC
          </h2>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Telefone exibido</label>
            <input
              type="text"
              value={cfgPhone}
              onChange={(e) => setCfgPhone(e.target.value)}
              className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Número WhatsApp (somente dígitos)</label>
            <input
              type="text"
              value={cfgWhatsapp}
              onChange={(e) => setCfgWhatsapp(e.target.value)}
              className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Endereço completo</label>
            <input
              type="text"
              value={cfgAddress}
              onChange={(e) => setCfgAddress(e.target.value)}
              className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Horário de funcionamento</label>
            <input
              type="text"
              value={cfgHours}
              onChange={(e) => setCfgHours(e.target.value)}
              className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={cfgCommerce}
              onChange={(e) => setCfgCommerce(e.target.checked)}
            />
            Habilitar aba de pedidos transacionais na Área do Cliente
          </label>
          {isAdmin ? (
            <button
              type="submit"
              className="px-5 py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-sm font-semibold"
            >
              Salvar configurações
            </button>
          ) : (
            <p className="text-xs text-amber-400">
              Somente administradores podem alterar configurações institucionais.
            </p>
          )}
        </form>
      )}
    </div>
  );
}
