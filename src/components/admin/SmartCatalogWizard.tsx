import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Edit3,
  Eye,
  FileCheck2,
  HelpCircle,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Send,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { IMAGE_COMPONENT_TAGS, PART_ZONES } from '@/src/config/store';
import {
  ensureBrandAdmin,
  ensureCategoryAdmin,
  findPotentialDuplicateProducts,
  generateSafeId,
  saveProductAdmin,
} from '@/src/services/firestoreService';
import {
  PENDING_ODERY_INROCK_STAGE,
  STAGED_CATALOG_PRODUCTS,
  type StagedSmartCatalogDraft,
} from '@/src/services/pendingSmartCatalogDraft';
import {
  analyzeSmartProduct,
  prepareFileForAnalysis,
  prepareRemoteUrlForAnalysis,
  readImageDimensions,
  type AnalysisImagePayload,
} from '@/src/services/smartCatalogService';
import { uploadValidatedImage, validateImageFile } from '@/src/services/storageService';
import {
  DEFAULT_MAX_NO_INTEREST_INSTALLMENTS,
  DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS,
  DEFAULT_PRODUCT_PRICE_BRL,
  DEFAULT_PRODUCT_PRICE_CENTS,
  isProductShellPackCompatible,
  reaisToCents,
} from '@/src/utils/pricing';
import type {
  Brand,
  Category,
  ComponentMeasurement,
  DataSourceTag,
  FieldProvenanceEntry,
  PartZone,
  Product,
  ProductCondition,
  ProductImageMetadata,
  PublicationStatus,
  SmartCatalogAnalysis,
  SmartDivergence,
  SmartMissingField,
} from '@/src/types/domain';

interface WizardPhotoItem {
  localId: string;
  file?: File;
  previewUrl: string;
  uploadedUrl?: string;
  fileSizeLabel?: string;
  resolutionLabel?: string;
  componentTag: string;
  visualNotes: string;
  isPrimary: boolean;
}

interface SmartCatalogWizardProps {
  categories: Array<Pick<Category, 'id' | 'name' | 'slug'>>;
  brands: Array<Pick<Brand, 'id' | 'name' | 'slug'>>;
  existingProducts: Product[];
  firestoreProductIds?: string[];
  actor: { uid: string; email: string; role: 'funcionario' | 'administrador' };
  getIdToken: () => Promise<string>;
  onSaved: (message: string) => Promise<void>;
}

const PROVENANCE_BADGE: Record<DataSourceTag, { label: string; className: string }> = {
  ficha_tecnica: {
    label: 'Ficha técnica',
    className: 'border-sky-800/70 bg-sky-950/50 text-sky-300',
  },
  inferido_foto: {
    label: 'Inferido das fotos',
    className: 'border-amber-700/70 bg-amber-950/50 text-amber-300',
  },
  cruzado: {
    label: 'Cruzado (ficha + fotos)',
    className: 'border-emerald-800/70 bg-emerald-950/50 text-emerald-300',
  },
  editado_admin: {
    label: 'Editado pelo admin',
    className: 'border-zinc-700 bg-zinc-800 text-zinc-200',
  },
  nao_informado: {
    label: 'Não informado',
    className: 'border-zinc-800 bg-zinc-900 text-zinc-400',
  },
};

function normalizeMatch(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function SmartCatalogWizard({
  categories,
  brands,
  existingProducts,
  firestoreProductIds = [],
  actor,
  getIdToken,
  onSaved,
}: SmartCatalogWizardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Etapa e controle
  const [step, setStep] = useState<'input' | 'review'>('input');
  const [editMode, setEditMode] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [savingAction, setSavingAction] = useState<'rascunho' | 'publicado' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Identidade de edição (novo ou rascunho/produto existente)
  const [targetProductId, setTargetProductId] = useState<string | null>(null);
  const [preferredNewProductId, setPreferredNewProductId] = useState<string | null>(null);
  const [duplicateAcknowledged, setDuplicateAcknowledged] = useState(false);

  // Entradas brutas
  const [photos, setPhotos] = useState<WizardPhotoItem[]>([]);
  const [urlInput, setUrlInput] = useState('');
  const [technicalSheet, setTechnicalSheet] = useState('');

  // Diagnóstico da análise
  const [divergences, setDivergences] = useState<SmartDivergence[]>([]);
  const [missingFields, setMissingFields] = useState<SmartMissingField[]>([]);
  const [provenance, setProvenance] = useState<Record<string, FieldProvenanceEntry>>({});

  // Dados estruturados do produto
  const [name, setName] = useState('');
  const [brandName, setBrandName] = useState('');
  const [model, setModel] = useState('');
  const [manufacturingPeriod, setManufacturingPeriod] = useState('Não informado');
  const [yearKnown, setYearKnown] = useState(false);
  const [year, setYear] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id || 'cat-baterias-completas');
  const [subcategory, setSubcategory] = useState('');
  const [condition, setCondition] = useState<ProductCondition>('Seminovo');
  const [partZone, setPartZone] = useState<PartZone>('geral');
  const [shellMaterial, setShellMaterial] = useState('Não informado');
  const [measurements, setMeasurements] = useState<ComponentMeasurement[]>([]);
  const [hardwareAndAccessories, setHardwareAndAccessories] = useState('Não informado');
  const [finishAndColor, setFinishAndColor] = useState('Não informado');
  const [color, setColor] = useState('');
  const [conservationState, setConservationState] = useState('');
  const [originality, setOriginality] = useState(
    'Não confirmada pelas fotos — verificar fisicamente antes de atestar originalidade.',
  );
  const [importantNotes, setImportantNotes] = useState('');
  const [usageMarks, setUsageMarks] = useState('');
  const [isRareOrVintage, setIsRareOrVintage] = useState(false);
  const [description, setDescription] = useState('');
  const [specs, setSpecs] = useState('');
  const [price, setPrice] = useState(String(DEFAULT_PRODUCT_PRICE_BRL));
  const [showPrice, setShowPrice] = useState(true);
  const [isProvisionalPrice, setIsProvisionalPrice] = useState(true);
  const [stockQty, setStockQty] = useState('1');
  const [available, setAvailable] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [publicationStatus, setPublicationStatus] = useState<PublicationStatus>('rascunho');

  const [hasAutoLoadedStage, setHasAutoLoadedStage] = useState(false);

  const categoryOptions = useMemo(() => {
    const merged = [...categories];
    const defaults = [
      { id: 'cat-baterias-acusticas', name: 'Baterias acústicas', slug: 'baterias-acusticas' },
      {
        id: 'cat-bateria-acustica-vintage',
        name: 'Bateria acústica vintage',
        slug: 'bateria-acustica-vintage',
      },
    ];
    for (const def of defaults) {
      if (!merged.some((c) => normalizeMatch(c.name) === normalizeMatch(def.name))) {
        merged.push(def);
      }
    }
    return merged;
  }, [categories]);

  const draftProducts = useMemo(
    () =>
      existingProducts.filter(
        (p) => !p.isDemo && (p.publicationStatus === 'rascunho' || p.publicationStatus === 'revisao' || !p.active),
      ),
    [existingProducts],
  );

  const pendingStagesForFirestore = useMemo(
    () =>
      STAGED_CATALOG_PRODUCTS.filter(
        (stage) => !firestoreProductIds.includes(stage.suggestedProductId),
      ),
    [firestoreProductIds],
  );

  const pendingStageAlreadyExists = pendingStagesForFirestore.length === 0;

  const potentialDuplicates = useMemo(
    () =>
      findPotentialDuplicateProducts(existingProducts, {
        name,
        brandName,
        model,
        excludeId: targetProductId,
      }),
    [existingProducts, name, brandName, model, targetProductId],
  );

  const resetForNewProduct = () => {
    photos.forEach((p) => {
      if (p.file && p.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(p.previewUrl);
      }
    });
    setStep('input');
    setEditMode(false);
    setTargetProductId(null);
    setPreferredNewProductId(null);
    setDuplicateAcknowledged(false);
    setPhotos([]);
    setUrlInput('');
    setTechnicalSheet('');
    setDivergences([]);
    setMissingFields([]);
    setProvenance({});
    setName('');
    setBrandName('');
    setModel('');
    setManufacturingPeriod('Não informado');
    setYearKnown(false);
    setYear('');
    setCategoryId(categories[0]?.id || 'cat-baterias-completas');
    setSubcategory('');
    setCondition('Seminovo');
    setPartZone('geral');
    setShellMaterial('Não informado');
    setMeasurements([]);
    setHardwareAndAccessories('Não informado');
    setFinishAndColor('Não informado');
    setColor('');
    setConservationState('');
    setOriginality(
      'Não confirmada pelas fotos — verificar fisicamente antes de atestar originalidade.',
    );
    setImportantNotes('');
    setUsageMarks('');
    setIsRareOrVintage(false);
    setDescription('');
    setSpecs('');
    setPrice(String(DEFAULT_PRODUCT_PRICE_BRL));
    setShowPrice(true);
    setIsProvisionalPrice(true);
    setStockQty('1');
    setAvailable(true);
    setFeatured(false);
    setPublicationStatus('rascunho');
    setErrorMsg(null);
  };

  const loadExistingProductIntoWizard = (p: Product) => {
    setErrorMsg(null);
    setTargetProductId(p.id);
    setPreferredNewProductId(null);
    setDuplicateAcknowledged(true);
    setName(p.name);
    setBrandName(p.brandName);
    setModel(p.model);
    setManufacturingPeriod(p.manufacturingPeriod || (p.yearKnown && p.year ? String(p.year) : 'Não informado'));
    setYearKnown(p.yearKnown);
    setYear(p.year ? String(p.year) : '');
    setCategoryId(p.categoryId || categories[0]?.id || 'cat-baterias-completas');
    setSubcategory(p.subcategory || '');
    setCondition(p.condition);
    setPartZone(p.partZone || 'geral');
    setShellMaterial(p.shellMaterial || 'Não informado');
    setMeasurements(p.componentMeasurements || []);
    setHardwareAndAccessories(p.hardwareAndAccessories || 'Não informado');
    setFinishAndColor(p.finishAndColor || 'Não informado');
    setColor(p.color || '');
    setConservationState(p.conservationState || '');
    setOriginality(
      p.originality ||
        'Não confirmada pelas fotos — verificar fisicamente antes de atestar originalidade.',
    );
    setImportantNotes(p.importantNotes || '');
    setUsageMarks(p.usageMarks || '');
    setIsRareOrVintage(p.isRareOrVintage);
    setDescription(p.description || '');
    setSpecs(p.specs || '');
    setPrice(String(p.price > 0 ? p.price : DEFAULT_PRODUCT_PRICE_BRL));
    setShowPrice(p.showPrice ?? true);
    setIsProvisionalPrice(Boolean(p.isProvisionalPrice));
    setStockQty(String(p.stockQty ?? 1));
    setAvailable(Boolean(p.available));
    setFeatured(Boolean(p.featured));
    setPublicationStatus(p.publicationStatus || (p.active ? 'publicado' : 'rascunho'));
    setProvenance(p.fieldProvenance || {});
    setDivergences([]);
    setMissingFields([]);

    const loadedPhotos: WizardPhotoItem[] = (p.imageMetadata && p.imageMetadata.length > 0
      ? p.imageMetadata.map((m, idx) => ({
          localId: `existing-${idx}-${Date.now()}`,
          previewUrl: m.url,
          uploadedUrl: m.url,
          componentTag: m.componentTag || 'Vista geral do kit',
          visualNotes: m.visualNotes || '',
          isPrimary: Boolean(m.isPrimary),
        }))
      : (p.imageUrls || []).map((url, idx) => ({
          localId: `existing-${idx}-${Date.now()}`,
          previewUrl: url,
          uploadedUrl: url,
          componentTag: idx === 0 ? 'Vista geral do kit' : 'Detalhe',
          visualNotes: '',
          isPrimary: idx === 0,
        })));

    setPhotos(loadedPhotos);
    setStep('review');
    setEditMode(true);
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);

    const remainingSlots = Math.max(0, 10 - photos.length);
    if (remainingSlots === 0) {
      setErrorMsg('Limite máximo de 10 fotografias por cadastro inteligente.');
      return;
    }

    const incoming = Array.from(fileList).slice(0, remainingSlots);
    const added: WizardPhotoItem[] = [];

    for (const file of incoming) {
      const validationError = validateImageFile(file);
      if (validationError) {
        setErrorMsg(validationError);
        continue;
      }
      const dims = await readImageDimensions(file);
      const previewUrl = URL.createObjectURL(file);
      added.push({
        localId: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl,
        fileSizeLabel: formatFileSize(file.size),
        resolutionLabel: dims ? `${dims.width}×${dims.height}px` : undefined,
        componentTag: photos.length === 0 && added.length === 0 ? 'Vista geral do kit' : 'Detalhe',
        visualNotes: '',
        isPrimary: photos.length === 0 && added.length === 0,
      });
    }

    if (added.length > 0) {
      setPhotos((prev) => [...prev, ...added]);
    }
  };

  const handleAddUrlPhoto = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!/^https:\/\//i.test(trimmed)) {
      setErrorMsg('Informe uma URL HTTPS válida para a fotografia.');
      return;
    }
    if (photos.length >= 10) {
      setErrorMsg('Limite máximo de 10 fotografias.');
      return;
    }
    setErrorMsg(null);
    setPhotos((prev) => [
      ...prev,
      {
        localId: `url-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        previewUrl: trimmed,
        uploadedUrl: trimmed,
        componentTag: prev.length === 0 ? 'Vista geral do kit' : 'Detalhe',
        visualNotes: '',
        isPrimary: prev.length === 0,
      },
    ]);
    setUrlInput('');
  };

  const handleRemovePhoto = (localId: string) => {
    setPhotos((prev) => {
      const target = prev.find((p) => p.localId === localId);
      if (target?.file && target.previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(target.previewUrl);
      }
      const filtered = prev.filter((p) => p.localId !== localId);
      if (filtered.length > 0 && !filtered.some((p) => p.isPrimary)) {
        filtered[0] = { ...filtered[0], isPrimary: true };
      }
      return filtered;
    });
  };

  const handleSetPrimaryPhoto = (localId: string) => {
    setPhotos((prev) =>
      prev.map((p) => ({
        ...p,
        isPrimary: p.localId === localId,
      })),
    );
  };

  const handleMarkEdited = (fieldKey: string) => {
    setProvenance((prev) => ({
      ...prev,
      [fieldKey]: {
        source: 'editado_admin',
        note: 'Revisado/ajustado manualmente pelo administrador.',
      },
    }));
  };

  const applyAnalysisToForm = (analysis: SmartCatalogAnalysis) => {
    setName(analysis.name || '');
    setBrandName(analysis.brandName || 'Não informado');
    setModel(analysis.model || 'Não informado');
    setManufacturingPeriod(analysis.manufacturingPeriod || 'Não informado');
    setYearKnown(Boolean(analysis.yearKnown && analysis.year));
    setYear(analysis.yearKnown && analysis.year ? String(analysis.year) : '');

    // Mapeia categoria para uma categoria existente ou pré-configurada
    const matchedCat =
      categoryOptions.find(
        (c) => normalizeMatch(c.name) === normalizeMatch(analysis.categoryName || ''),
      ) ||
      categoryOptions.find((c) =>
        normalizeMatch(c.name).includes(normalizeMatch(analysis.categoryName || '')),
      ) ||
      categoryOptions[0];
    if (matchedCat) {
      setCategoryId(matchedCat.id);
    }

    setSubcategory(analysis.subcategory || '');
    setCondition(analysis.condition || 'Seminovo');
    setPartZone(analysis.partZone || 'geral');
    setShellMaterial(analysis.shellMaterial || 'Não informado');
    setMeasurements(analysis.componentMeasurements || []);
    setHardwareAndAccessories(analysis.hardwareAndAccessories || 'Não informado');
    setFinishAndColor(analysis.finishAndColor || 'Não informado');
    setColor(analysis.color || '');
    setConservationState(analysis.conservationState || '');
    setOriginality(
      analysis.originality ||
        'Não confirmada pelas fotos — verificar fisicamente antes de atestar originalidade.',
    );
    setImportantNotes(analysis.importantNotes || '');
    setUsageMarks(analysis.usageMarks || '');
    setIsRareOrVintage(Boolean(analysis.isRareOrVintage || analysis.condition === 'Vintage'));
    setDescription(analysis.commercialDescription || '');
    setSpecs(analysis.specsSummary || '');
    setStockQty(String(Math.max(1, analysis.suggestedStockQty || 1)));
    setDivergences(analysis.divergences || []);
    setMissingFields(analysis.missingFields || []);
    setProvenance(analysis.fieldProvenance || {});
    setPublicationStatus('revisao');

    // Aplica classificação por componente em cada foto
    if (analysis.imageAnalyses && analysis.imageAnalyses.length > 0) {
      const recommendedIdx = analysis.imageAnalyses.find((ia) => ia.recommendedPrimary)?.index;
      setPhotos((prev) =>
        prev.map((photo, idx) => {
          const matched = analysis.imageAnalyses.find((ia) => ia.index === idx);
          return {
            ...photo,
            componentTag: matched?.componentTag || photo.componentTag,
            visualNotes: matched?.visualNotes || photo.visualNotes,
            isPrimary:
              typeof recommendedIdx === 'number' ? idx === recommendedIdx : idx === 0,
          };
        }),
      );
    }
  };

  const loadStagedDraft = (stage: StagedSmartCatalogDraft) => {
    setErrorMsg(null);
    setTargetProductId(
      firestoreProductIds.includes(stage.suggestedProductId) ? stage.suggestedProductId : null,
    );
    setPreferredNewProductId(stage.suggestedProductId || null);
    setDuplicateAcknowledged(false);
    setTechnicalSheet(stage.technicalSheet);
    setPhotos(
      stage.photos.map((p, idx) => ({
        localId: `staged-${stage.stagedKey}-${idx}`,
        previewUrl: p.url,
        uploadedUrl: p.url,
        resolutionLabel: p.resolutionLabel,
        componentTag: p.componentTag,
        visualNotes: p.visualNotes,
        isPrimary: p.isPrimary,
      })),
    );
    applyAnalysisToForm(stage.analysis);
    if (stage.commercialPricing && stage.commercialPricing.price > 0) {
      setPrice(String(stage.commercialPricing.price));
      setShowPrice(stage.commercialPricing.showPrice);
      setIsProvisionalPrice(false);
    } else {
      setPrice(String(DEFAULT_PRODUCT_PRICE_BRL));
      setShowPrice(true);
      setIsProvisionalPrice(true);
    }
    setStep('review');
    setEditMode(false);
  };

  useEffect(() => {
    if (!hasAutoLoadedStage && pendingStagesForFirestore.length > 0) {
      loadStagedDraft(pendingStagesForFirestore[0] || PENDING_ODERY_INROCK_STAGE);
      setHasAutoLoadedStage(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasAutoLoadedStage, pendingStagesForFirestore.length]);

  const handleAnalyzeProduct = async () => {
    if (photos.length === 0 && !technicalSheet.trim()) {
      setErrorMsg('Envie pelo menos uma fotografia ou cole a ficha técnica antes de analisar.');
      return;
    }

    setErrorMsg(null);
    setAnalyzing(true);
    try {
      const idToken = await getIdToken();
      const imagePayloads: AnalysisImagePayload[] = [];
      let skippedRemoteCount = 0;

      for (const item of photos) {
        if (item.file) {
          imagePayloads.push(await prepareFileForAnalysis(item.file));
        } else if (item.uploadedUrl) {
          const remotePart = await prepareRemoteUrlForAnalysis(item.uploadedUrl);
          if (remotePart) {
            imagePayloads.push(remotePart);
          } else {
            skippedRemoteCount++;
          }
        }
      }

      if (imagePayloads.length === 0 && !technicalSheet.trim()) {
        throw new Error(
          skippedRemoteCount > 0
            ? 'As URLs externas bloquearam leitura CORS no navegador. Envie os arquivos de foto diretamente para análise visual.'
            : 'Nenhuma imagem válida disponível para análise.',
        );
      }

      const analysis = await analyzeSmartProduct({
        idToken,
        images: imagePayloads,
        technicalSheet,
        existingCategories: categories,
        existingBrands: brands,
      });

      applyAnalysisToForm(analysis);
      setDuplicateAcknowledged(false);
      setStep('review');
      setEditMode(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Erro ao analisar o instrumento. Tente novamente.',
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handlePersist = async (targetStatus: 'rascunho' | 'publicado') => {
    setErrorMsg(null);

    if (!name.trim() || name.trim().length < 2) {
      setErrorMsg('Informe o nome do instrumento antes de salvar.');
      setEditMode(true);
      return;
    }

    if (targetStatus === 'publicado') {
      if (photos.length === 0) {
        setErrorMsg('Adicione pelo menos uma fotografia real antes de publicar no catálogo.');
        return;
      }
      if (potentialDuplicates.length > 0 && !duplicateAcknowledged) {
        setErrorMsg(
          'Existe um item semelhante já cadastrado. Confirme no alerta de duplicidade que deseja cadastrar esta unidade separadamente ou abra o item existente.',
        );
        return;
      }
    }

    setSavingAction(targetStatus);
    try {
      const productId = targetProductId || preferredNewProductId || generateSafeId('prod');
      const isNew = !firestoreProductIds.includes(productId);

      // 1. Garante marca e categoria no Firestore (ou resolve existentes)
      const resolvedBrand = await ensureBrandAdmin(
        brandName && brandName !== 'Não informado' ? brandName : 'Outras Marcas',
        brands,
        actor,
      );

      const selectedCategory =
        categoryOptions.find((c) => c.id === categoryId) || categoryOptions[0];
      const resolvedCategory = await ensureCategoryAdmin(
        selectedCategory.name,
        categories,
        actor,
      );

      // 2. Faz upload dos arquivos originais em alta resolução (sem alteração/substituição)
      const uploadedItems: WizardPhotoItem[] = [];
      for (const item of photos) {
        if (item.uploadedUrl && item.uploadedUrl.startsWith('/assets/aistudio/')) {
          let finalUrl = item.uploadedUrl;
          try {
            const resp = await fetch(item.uploadedUrl);
            if (resp.ok) {
              const blob = await resp.blob();
              const fileName = item.uploadedUrl.split('/').pop() || 'foto_original.png';
              const fileObj = new File([blob], fileName, {
                type: blob.type || 'image/png',
              });
              const uploaded = await uploadValidatedImage(fileObj, `products/${productId}`);
              finalUrl = uploaded.url;
            }
          } catch {
            // Mantém caminho original local /assets/aistudio/... se Storage não estiver disponível
          }
          uploadedItems.push({
            ...item,
            previewUrl: finalUrl,
            uploadedUrl: finalUrl,
          });
        } else if (item.uploadedUrl) {
          uploadedItems.push(item);
        } else if (item.file) {
          const uploaded = await uploadValidatedImage(item.file, `products/${productId}`);
          if (item.previewUrl.startsWith('blob:')) {
            URL.revokeObjectURL(item.previewUrl);
          }
          uploadedItems.push({
            ...item,
            file: undefined,
            previewUrl: uploaded.url,
            uploadedUrl: uploaded.url,
          });
        }
      }

      // Garante foto principal no índice 0 para miniaturas/listagem
      const orderedItems = [...uploadedItems].sort((a, b) =>
        a.isPrimary === b.isPrimary ? 0 : a.isPrimary ? -1 : 1,
      );

      const imageUrls = orderedItems
        .map((i) => i.uploadedUrl || i.previewUrl)
        .filter((u) => /^(\/assets\/|https?:\/\/)/i.test(u));

      const imageMetadata: ProductImageMetadata[] = orderedItems.map((item, idx) => ({
        url: item.uploadedUrl || item.previewUrl,
        componentTag: item.componentTag || 'Geral',
        visualNotes: item.visualNotes || '',
        isPrimary: idx === 0,
        sortOrder: idx,
      }));

      const isPublished = targetStatus === 'publicado';
      const rawPrice = Number(price) || 0;
      const hasCustomPrice = rawPrice > 0;
      const resolvedPrice = hasCustomPrice ? rawPrice : DEFAULT_PRODUCT_PRICE_BRL;
      const resolvedPriceCents = reaisToCents(resolvedPrice);
      const supportsShellPack = isProductShellPackCompatible({
        categoryName: resolvedCategory.name,
        subcategory: subcategory.trim() || undefined,
        name: name.trim(),
      });

      await saveProductAdmin(
        {
          id: productId,
          name: name.trim(),
          brandId: resolvedBrand.id,
          brandName: resolvedBrand.name,
          model: model.trim() || 'Não informado',
          categoryId: resolvedCategory.id,
          categoryName: resolvedCategory.name,
          subcategory: subcategory.trim() || undefined,
          condition,
          manufacturingPeriod: manufacturingPeriod.trim() || undefined,
          yearKnown,
          year: yearKnown && year ? Number(year) : undefined,
          shellMaterial: shellMaterial.trim() || undefined,
          componentMeasurements: measurements,
          hardwareAndAccessories: hardwareAndAccessories.trim() || undefined,
          finishAndColor: finishAndColor.trim() || undefined,
          color: color.trim() || undefined,
          conservationState: conservationState.trim() || undefined,
          originality: originality.trim() || undefined,
          importantNotes: importantNotes.trim() || undefined,
          usageMarks: usageMarks.trim() || undefined,
          isRareOrVintage,
          partZone,
          description: description.trim() || name.trim(),
          specs: specs.trim() || undefined,
          price: resolvedPrice,
          priceCents: resolvedPriceCents,
          defaultPrice: DEFAULT_PRODUCT_PRICE_BRL,
          defaultPriceCents: DEFAULT_PRODUCT_PRICE_CENTS,
          completePrice: resolvedPrice,
          completePriceCents: resolvedPriceCents,
          supportsShellPack,
          purchaseConfigurations: supportsShellPack ? ['complete', 'shell_pack'] : ['complete'],
          maxNoInterestInstallments: DEFAULT_MAX_NO_INTEREST_INSTALLMENTS,
          maxWithInterestInstallments: DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS,
          isProvisionalPrice: hasCustomPrice ? isProvisionalPrice : true,
          commercialUpdatedAt: new Date().toISOString(),
          commercialStatus: available ? 'Disponível' : 'Reservado',
          showPrice: hasCustomPrice ? showPrice : true,
          stockQty: Math.max(0, Number(stockQty) || 0),
          available,
          publicationStatus: targetStatus,
          active: isPublished,
          featured,
          isDemo: false,
          imageUrls,
          imageMetadata,
          videos: existingProducts.find((p) => p.id === productId)?.videos,
          fieldProvenance: provenance,
          updatedBy: actor.uid,
        },
        isNew,
        actor,
      );

      setPhotos(orderedItems);
      setTargetProductId(productId);
      setPreferredNewProductId(null);
      setPublicationStatus(targetStatus);

      await onSaved(
        isPublished
          ? `Produto "${name.trim()}" publicado na categoria ${resolvedCategory.name} com fotos originais preservadas.`
          : `Rascunho "${name.trim()}" salvo com sucesso (não visível publicamente até aprovação).`,
      );

      if (isPublished) {
        resetForNewProduct();
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar o produto no Firestore/Storage.',
      );
    } finally {
      setSavingAction(null);
    }
  };

  const renderProvenanceBadge = (fieldKey: string) => {
    const entry = provenance[fieldKey];
    const source: DataSourceTag = entry?.source || 'nao_informado';
    const meta = PROVENANCE_BADGE[source] || PROVENANCE_BADGE.nao_informado;
    return (
      <span
        title={entry?.note || meta.label}
        className={`inline-flex items-center px-2 py-0.5 rounded border text-[10px] font-medium ${meta.className}`}
      >
        {meta.label}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="p-5 rounded-xl border border-zinc-800 bg-[#141418] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono text-red-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Cadastro Inteligente · Visão + Ficha Técnica</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-white">
            Catalogação Assistida por Fotografias
          </h2>
          <p className="text-xs text-zinc-400 max-w-2xl">
            Envie as fotos reais em alta resolução e cole a ficha técnica. O sistema organiza os campos, identifica componentes por foto, aponta lacunas ou divergências e aguarda sua aprovação humana antes de publicar.
          </p>
        </div>

        <button
          type="button"
          onClick={resetForNewProduct}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo produto
        </button>
      </div>

      {/* Pré-cadastros preparados para conferência/sincronização administrativa */}
      {!pendingStageAlreadyExists && (
        <div className="p-4 rounded-xl border border-amber-700/70 bg-amber-950/25 flex flex-col gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              Instrumentos preparados para gravação / revisão no Firestore ({pendingStagesForFirestore.length})
            </p>
            <p className="text-[11px] text-zinc-300">
              Selecione qualquer instrumento abaixo para revisar ou gravar diretamente no banco de dados Firestore sem duplicatas.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {pendingStagesForFirestore.map((stage) => (
              <button
                key={stage.stagedKey}
                type="button"
                onClick={() => loadStagedDraft(stage)}
                className="px-3.5 py-2 rounded-md bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold shrink-0"
              >
                Carregar {stage.analysis.brandName} {stage.analysis.model} ({stage.photos.length} fotos)
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Drafts / Pending Review Strip */}
      {draftProducts.length > 0 && (
        <div className="p-4 rounded-xl border border-zinc-800 bg-[#141418] space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-zinc-300">
              Rascunhos e itens aguardando revisão ({draftProducts.length})
            </p>
            <span className="text-[11px] text-zinc-500">
              Itens não publicados não aparecem na loja pública
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {draftProducts.map((draft) => (
              <button
                key={draft.id}
                type="button"
                onClick={() => loadExistingProductIntoWizard(draft)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md border text-xs transition-colors ${
                  targetProductId === draft.id
                    ? 'border-red-500 bg-red-950/30 text-white'
                    : 'border-zinc-800 bg-zinc-950 text-zinc-300 hover:border-zinc-700 hover:text-white'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                <span className="truncate max-w-[220px]">{draft.name}</span>
                <span className="text-[10px] font-mono text-zinc-500">
                  {draft.publicationStatus || 'rascunho'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-lg border border-red-800/80 bg-red-950/40 text-xs text-red-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* STEP 1: INPUT (FOTOS + FICHA TÉCNICA) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload de fotografias */}
        <div className="lg:col-span-6 p-5 rounded-xl border border-zinc-800 bg-[#141418] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Camera className="w-4 h-4 text-red-500" />
              1. Fotografias do instrumento ({photos.length}/10)
            </h3>
            <span className="text-[11px] text-zinc-500">Originais preservadas até 15 MB</span>
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleFilesSelected(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
            className="border border-dashed border-zinc-700 hover:border-red-500/80 rounded-xl p-6 text-center bg-zinc-950/70 cursor-pointer transition-colors space-y-2"
          >
            <ImagePlus className="w-7 h-7 text-red-500 mx-auto" />
            <p className="text-xs font-medium text-zinc-200">
              Clique ou arraste múltiplas fotografias (JPG, PNG ou WEBP)
            </p>
            <p className="text-[11px] text-zinc-500">
              Inclua vista geral, badge/selo, canoas/aros, tambores, pratos e eventuais marcas de uso.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
          </div>

          <div className="flex gap-2">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Ou cole URL HTTPS da foto real"
              className="flex-1 px-3 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-xs text-white"
            />
            <button
              type="button"
              onClick={handleAddUrlPhoto}
              className="px-3 py-2 rounded-md bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white shrink-0"
            >
              Adicionar URL
            </button>
          </div>

          {photos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-1">
              {photos.map((photo, idx) => (
                <div
                  key={photo.localId}
                  className={`rounded-lg border overflow-hidden bg-zinc-950 ${
                    photo.isPrimary ? 'border-red-600' : 'border-zinc-800'
                  }`}
                >
                  <div className="relative aspect-[4/3] bg-zinc-900">
                    <img
                      src={photo.previewUrl}
                      alt={`Foto ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => handleSetPrimaryPhoto(photo.localId)}
                      title="Definir como foto principal"
                      className={`absolute top-1.5 left-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                        photo.isPrimary
                          ? 'bg-red-600 text-white'
                          : 'bg-zinc-950/80 text-zinc-300 hover:text-white'
                      }`}
                    >
                      <Star className={`w-3 h-3 ${photo.isPrimary ? 'fill-current' : ''}`} />
                      {photo.isPrimary ? 'Principal' : `#${idx + 1}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemovePhoto(photo.localId)}
                      aria-label={`Remover foto ${idx + 1}`}
                      className="absolute top-1.5 right-1.5 p-1 rounded bg-zinc-950/85 text-zinc-300 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-2 space-y-1">
                    <p className="text-[11px] font-medium text-zinc-200 truncate">
                      {photo.componentTag}
                    </p>
                    {(photo.resolutionLabel || photo.fileSizeLabel) && (
                      <p className="text-[10px] font-mono text-zinc-500">
                        {[photo.resolutionLabel, photo.fileSizeLabel].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Ficha técnica + Analisar */}
        <div className="lg:col-span-6 p-5 rounded-xl border border-zinc-800 bg-[#141418] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              2. Ficha técnica e anotações da loja
            </h3>
            <span className="text-[11px] text-zinc-500">
              {technicalSheet.length}/12.000 caracteres
            </span>
          </div>

          <textarea
            rows={9}
            value={technicalSheet}
            onChange={(e) => setTechnicalSheet(e.target.value)}
            placeholder={`Cole ou escreva os dados conhecidos do instrumento. Exemplo:\n- Marca e modelo: Tama Superstar Classic Maple\n- Medidas: Bumbo 22x18, Tom 10x7, Tom 12x8, Surdo 16x14, Caixa 14x6.5\n- Ano/período: 2019 (ou "desconhecido")\n- Originalidade: Aros e canoas originais, peles Evans G2 novas\n- Condição e detalhes: Seminovo, pequeno risco no aro do bumbo\n- Valor sugerido / estoque: R$ 9.800 / 1 unidade`}
            className="w-full px-3.5 py-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-100 leading-relaxed font-mono placeholder:text-zinc-600 focus:outline-none focus:border-red-600"
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-zinc-400">
              A análise cruza fotos e ficha sem inventar medidas, anos ou originalidade.
            </p>
            <button
              type="button"
              onClick={handleAnalyzeProduct}
              disabled={analyzing || (photos.length === 0 && !technicalSheet.trim())}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-semibold shrink-0"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analisando fotos e ficha...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Analisar produto
                </>
              )}
            </button>
          </div>

          {analyzing && (
            <div className="p-3.5 rounded-lg border border-zinc-800 bg-zinc-950/80 text-xs text-zinc-300 flex items-center gap-3">
              <Loader2 className="w-4 h-4 text-red-500 animate-spin shrink-0" />
              <div>
                <p className="font-medium text-white">Processando identificação visual e cruzamento técnico</p>
                <p className="text-[11px] text-zinc-400">
                  Classificando componentes nas fotografias, verificando divergências e organizando campos estruturados...
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* STEP 2: TELA DE CONFERÊNCIA, DIVERGÊNCIAS, EDIÇÃO E APROVAÇÃO */}
      {step === 'review' && (
        <div className="space-y-6 pt-2 border-t border-zinc-800">
          {/* Header de conferência + ações principais */}
          <div className="p-5 rounded-xl border border-zinc-800 bg-[#141418] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-zinc-800 text-[11px] font-mono text-zinc-200">
                  <FileCheck2 className="w-3.5 h-3.5 text-red-400" />
                  Conferência humana obrigatória
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded border border-zinc-700 text-[11px] font-mono text-zinc-300">
                  Status: {publicationStatus}
                </span>
              </div>
              <h3 className="font-display text-2xl font-bold text-white">
                {name || 'Instrumento em revisão'}
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setEditMode((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md border text-xs font-semibold transition-colors ${
                  editMode
                    ? 'border-red-500 bg-red-950/40 text-white'
                    : 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200'
                }`}
              >
                {editMode ? <Eye className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                {editMode ? 'Modo conferência' : 'Editar'}
              </button>

              <button
                type="button"
                disabled={savingAction !== null}
                onClick={() => handlePersist('rascunho')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white text-xs font-semibold"
              >
                {savingAction === 'rascunho' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                Salvar como rascunho
              </button>

              <button
                type="button"
                disabled={savingAction !== null}
                onClick={() => handlePersist('publicado')}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-md bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-semibold"
              >
                {savingAction === 'publicado' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Publicar
              </button>
            </div>
          </div>

          {/* Alertas de Duplicidade, Divergências e Informações Ausentes */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Possíveis divergências */}
            <div className="p-4 rounded-xl border border-zinc-800 bg-[#141418] space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                Divergências detectadas (Ficha × Fotos) ({divergences.length})
              </h4>
              {divergences.length === 0 ? (
                <p className="text-xs text-emerald-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Nenhuma divergência relevante encontrada entre a ficha técnica e as fotografias.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {divergences.map((div, idx) => (
                    <li
                      key={`${div.field}-${idx}`}
                      className="p-3 rounded-lg border border-amber-800/60 bg-amber-950/25 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-amber-200">{div.field}</span>
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-amber-900/50 text-amber-200">
                          {div.severity}
                        </span>
                      </div>
                      <p className="text-zinc-300">
                        <strong className="text-zinc-400">Ficha:</strong> {div.sheetValue}
                      </p>
                      <p className="text-zinc-300">
                        <strong className="text-zinc-400">Fotos:</strong> {div.visualObservation}
                      </p>
                      {div.note && <p className="text-[11px] text-amber-300/90">{div.note}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Informações ausentes */}
            <div className="p-4 rounded-xl border border-zinc-800 bg-[#141418] space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-sky-400" />
                Informações ausentes ou pendentes ({missingFields.length})
              </h4>
              {missingFields.length === 0 ? (
                <p className="text-xs text-zinc-400">
                  Todos os campos principais foram preenchidos a partir da ficha ou das fotos.
                </p>
              ) : (
                <ul className="space-y-2">
                  {missingFields.map((miss, idx) => (
                    <li
                      key={`${miss.field}-${idx}`}
                      className="p-2.5 rounded-lg border border-zinc-800 bg-zinc-950/80 text-xs flex flex-col gap-0.5"
                    >
                      <span className="font-semibold text-zinc-200">{miss.field}</span>
                      <span className="text-[11px] text-zinc-400">{miss.reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Alerta de Duplicidade */}
          {potentialDuplicates.length > 0 && (
            <div className="p-4 rounded-xl border border-amber-700/80 bg-amber-950/30 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5 text-xs">
                    <p className="font-semibold text-amber-200">
                      Possível produto duplicado detectado no catálogo ({potentialDuplicates.length})
                    </p>
                    <p className="text-zinc-300">
                      Para evitar duplicidade, você pode abrir e atualizar um registro existente ou confirmar que esta é uma nova unidade distinta.
                    </p>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-amber-200 shrink-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={duplicateAcknowledged}
                    onChange={(e) => setDuplicateAcknowledged(e.target.checked)}
                  />
                  Confirmar como unidade distinta
                </label>
              </div>

              <div className="flex flex-wrap gap-2">
                {potentialDuplicates.slice(0, 4).map((dup) => (
                  <button
                    key={dup.id}
                    type="button"
                    onClick={() => loadExistingProductIntoWizard(dup)}
                    className="px-3 py-1.5 rounded bg-zinc-900 border border-zinc-700 hover:border-amber-400 text-xs text-white"
                  >
                    Atualizar existente: {dup.name} ({dup.brandName})
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Galeria com Identificação por Componente */}
          {photos.length > 0 && (
            <div className="p-5 rounded-xl border border-zinc-800 bg-[#141418] space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-white">
                  Galeria e Identificação por Componente ({photos.length})
                </h4>
                <span className="text-[11px] text-zinc-400">
                  As fotografias originais serão preservadas no Firebase Storage sem alteração.
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {photos.map((photo, idx) => (
                  <div
                    key={photo.localId}
                    className={`rounded-lg border p-3 bg-zinc-950 space-y-2.5 ${
                      photo.isPrimary ? 'border-red-600' : 'border-zinc-800'
                    }`}
                  >
                    <div className="relative aspect-[4/3] rounded overflow-hidden bg-zinc-900">
                      <img
                        src={photo.previewUrl}
                        alt={photo.componentTag}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleSetPrimaryPhoto(photo.localId)}
                        className={`absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                          photo.isPrimary
                            ? 'bg-red-600 text-white'
                            : 'bg-zinc-950/85 text-zinc-200 hover:bg-zinc-800'
                        }`}
                      >
                        <Star className={`w-3 h-3 ${photo.isPrimary ? 'fill-current' : ''}`} />
                        {photo.isPrimary ? 'Foto principal' : 'Tornar principal'}
                      </button>
                    </div>

                    <div className="space-y-2">
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">
                          Componente identificado (Foto #{idx + 1})
                        </label>
                        <select
                          value={
                            IMAGE_COMPONENT_TAGS.includes(
                              photo.componentTag as (typeof IMAGE_COMPONENT_TAGS)[number],
                            )
                              ? photo.componentTag
                              : '__custom__'
                          }
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val !== '__custom__') {
                              setPhotos((prev) =>
                                prev.map((p) =>
                                  p.localId === photo.localId ? { ...p, componentTag: val } : p,
                                ),
                              );
                            }
                          }}
                          className="w-full px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-800 text-xs text-white"
                        >
                          {IMAGE_COMPONENT_TAGS.map((tag) => (
                            <option key={tag} value={tag}>
                              {tag}
                            </option>
                          ))}
                          {!IMAGE_COMPONENT_TAGS.includes(
                            photo.componentTag as (typeof IMAGE_COMPONENT_TAGS)[number],
                          ) && (
                            <option value="__custom__">{photo.componentTag}</option>
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">
                          Observação visual da imagem
                        </label>
                        <input
                          type="text"
                          value={photo.visualNotes}
                          onChange={(e) =>
                            setPhotos((prev) =>
                              prev.map((p) =>
                                p.localId === photo.localId
                                  ? { ...p, visualNotes: e.target.value }
                                  : p,
                              ),
                            )
                          }
                          placeholder="Observação objetiva do que aparece nesta foto"
                          className="w-full px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-800 text-xs text-zinc-200"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dados Estruturados do Produto */}
          <div className="p-5 rounded-xl border border-zinc-800 bg-[#141418] space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
              <h4 className="text-sm font-semibold text-white">
                Dados Estruturados para Catálogo JM DRUMS
              </h4>
              <span className="text-[11px] text-zinc-400">
                {editMode
                  ? 'Edição livre habilitada em todos os campos'
                  : 'Modo conferência — clique em "Editar" acima para ajustar qualquer campo'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Nome do instrumento */}
              <div className="lg:col-span-2 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-zinc-400">Nome do instrumento *</label>
                  {renderProvenanceBadge('name')}
                </div>
                <input
                  type="text"
                  readOnly={!editMode}
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    handleMarkEdited('name');
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white read-only:opacity-90"
                />
              </div>

              {/* Marca */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-zinc-400">Marca *</label>
                  {renderProvenanceBadge('brandName')}
                </div>
                <input
                  type="text"
                  list="smart-catalog-brands"
                  readOnly={!editMode}
                  value={brandName}
                  onChange={(e) => {
                    setBrandName(e.target.value);
                    handleMarkEdited('brandName');
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                />
                <datalist id="smart-catalog-brands">
                  {brands.map((b) => (
                    <option key={b.id} value={b.name} />
                  ))}
                </datalist>
              </div>

              {/* Modelo */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-zinc-400">Modelo</label>
                  {renderProvenanceBadge('model')}
                </div>
                <input
                  type="text"
                  readOnly={!editMode}
                  value={model}
                  onChange={(e) => {
                    setModel(e.target.value);
                    handleMarkEdited('model');
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                />
              </div>

              {/* Período de fabricação */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-zinc-400">Período de fabricação</label>
                  {renderProvenanceBadge('manufacturingPeriod')}
                </div>
                <input
                  type="text"
                  readOnly={!editMode}
                  value={manufacturingPeriod}
                  onChange={(e) => {
                    setManufacturingPeriod(e.target.value);
                    handleMarkEdited('manufacturingPeriod');
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                />
                <div className="flex items-center gap-3 pt-1">
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-300">
                    <input
                      type="checkbox"
                      disabled={!editMode}
                      checked={yearKnown}
                      onChange={(e) => {
                        setYearKnown(e.target.checked);
                        handleMarkEdited('manufacturingPeriod');
                      }}
                    />
                    Ano exato confirmado
                  </label>
                  {yearKnown && (
                    <input
                      type="number"
                      min={1920}
                      max={2035}
                      readOnly={!editMode}
                      placeholder="Ano"
                      value={year}
                      onChange={(e) => setYear(e.target.value)}
                      className="w-24 px-2 py-1 rounded bg-zinc-950 border border-zinc-800 text-xs text-white tabular-nums"
                    />
                  )}
                </div>
              </div>

              {/* Categoria */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-zinc-400">Categoria do catálogo</label>
                  {renderProvenanceBadge('categoryName')}
                </div>
                <select
                  disabled={!editMode}
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    handleMarkEdited('categoryName');
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white disabled:opacity-90"
                >
                  {categoryOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Subcategoria */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-zinc-400">Subcategoria</label>
                  {renderProvenanceBadge('subcategory')}
                </div>
                <input
                  type="text"
                  readOnly={!editMode}
                  value={subcategory}
                  onChange={(e) => {
                    setSubcategory(e.target.value);
                    handleMarkEdited('subcategory');
                  }}
                  placeholder="Ex: Shell Pack, Caixa Metal, Crash B20"
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                />
              </div>

              {/* Estado de conservação */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-zinc-400">Estado de conservação</label>
                  {renderProvenanceBadge('condition')}
                </div>
                <select
                  disabled={!editMode}
                  value={condition}
                  onChange={(e) => {
                    const next = e.target.value as ProductCondition;
                    setCondition(next);
                    if (next === 'Vintage') setIsRareOrVintage(true);
                    handleMarkEdited('condition');
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white disabled:opacity-90"
                >
                  <option value="Novo">Novo</option>
                  <option value="Seminovo">Seminovo</option>
                  <option value="Vintage">Vintage</option>
                </select>
              </div>

              {/* Zona 3D */}
              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400">Zona (Explorador 3D)</label>
                <select
                  disabled={!editMode}
                  value={partZone}
                  onChange={(e) => setPartZone(e.target.value as PartZone)}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white disabled:opacity-90"
                >
                  {PART_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.label}
                    </option>
                  ))}
                  <option value="geral">Geral</option>
                </select>
              </div>

              {/* Material de construção */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-zinc-400">Material de construção</label>
                  {renderProvenanceBadge('shellMaterial')}
                </div>
                <input
                  type="text"
                  readOnly={!editMode}
                  value={shellMaterial}
                  onChange={(e) => {
                    setShellMaterial(e.target.value);
                    handleMarkEdited('shellMaterial');
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                />
              </div>

              {/* Acabamento e cor */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-zinc-400">Acabamento e cor</label>
                  {renderProvenanceBadge('finishAndColor')}
                </div>
                <input
                  type="text"
                  readOnly={!editMode}
                  value={finishAndColor}
                  onChange={(e) => {
                    setFinishAndColor(e.target.value);
                    handleMarkEdited('finishAndColor');
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white"
                />
              </div>

              {/* Originalidade */}
              <div className="md:col-span-2 lg:col-span-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-zinc-400">Originalidade</label>
                  {renderProvenanceBadge('originality')}
                </div>
                <input
                  type="text"
                  readOnly={!editMode}
                  value={originality}
                  onChange={(e) => {
                    setOriginality(e.target.value);
                    handleMarkEdited('originality');
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>
            </div>

            {/* Medidas individuais dos componentes */}
            <div className="space-y-3 pt-2 border-t border-zinc-800/80">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h5 className="text-xs font-semibold text-zinc-200">
                    Medidas individuais dos componentes ({measurements.length})
                  </h5>
                  {renderProvenanceBadge('componentMeasurements')}
                </div>
                {editMode && (
                  <button
                    type="button"
                    onClick={() => {
                      setMeasurements((prev) => [
                        ...prev,
                        { component: '', diameter: '', depth: '', notes: '' },
                      ]);
                      handleMarkEdited('componentMeasurements');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-[11px] text-white"
                  >
                    <Plus className="w-3 h-3" />
                    Adicionar medida
                  </button>
                )}
              </div>

              {measurements.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  Nenhuma medida individual confirmada ainda. Clique em "Editar" para informar diâmetro e profundidade manualmente.
                </p>
              ) : (
                <div className="space-y-2">
                  {measurements.map((m, idx) => (
                    <div
                      key={`measure-${idx}`}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 rounded-lg bg-zinc-950 border border-zinc-800 items-center"
                    >
                      <input
                        type="text"
                        readOnly={!editMode}
                        placeholder="Componente (ex: Bumbo)"
                        value={m.component}
                        onChange={(e) =>
                          setMeasurements((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, component: e.target.value } : item,
                            ),
                          )
                        }
                        className="sm:col-span-3 px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-800 text-xs text-white"
                      />
                      <input
                        type="text"
                        readOnly={!editMode}
                        placeholder='Diâmetro (ex: 22")'
                        value={m.diameter}
                        onChange={(e) =>
                          setMeasurements((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, diameter: e.target.value } : item,
                            ),
                          )
                        }
                        className="sm:col-span-2 px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-800 text-xs text-white font-mono"
                      />
                      <input
                        type="text"
                        readOnly={!editMode}
                        placeholder='Profund. (ex: 18")'
                        value={m.depth}
                        onChange={(e) =>
                          setMeasurements((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, depth: e.target.value } : item,
                            ),
                          )
                        }
                        className="sm:col-span-2 px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-800 text-xs text-white font-mono"
                      />
                      <input
                        type="text"
                        readOnly={!editMode}
                        placeholder="Observações do componente"
                        value={m.notes || ''}
                        onChange={(e) =>
                          setMeasurements((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, notes: e.target.value } : item,
                            ),
                          )
                        }
                        className="sm:col-span-4 px-2.5 py-1.5 rounded bg-zinc-900 border border-zinc-800 text-xs text-zinc-300"
                      />
                      {editMode && (
                        <button
                          type="button"
                          onClick={() =>
                            setMeasurements((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remover medida"
                          className="sm:col-span-1 p-1.5 rounded text-red-400 hover:bg-red-950/40 justify-self-end"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Ferragens, Marcas de uso, Descrição e Preço */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-zinc-800/80">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-zinc-400">Ferragens e acessórios</label>
                  {renderProvenanceBadge('hardwareAndAccessories')}
                </div>
                <textarea
                  rows={3}
                  readOnly={!editMode}
                  value={hardwareAndAccessories}
                  onChange={(e) => {
                    setHardwareAndAccessories(e.target.value);
                    handleMarkEdited('hardwareAndAccessories');
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-zinc-400">Marcas de uso e desgaste</label>
                  {renderProvenanceBadge('usageMarks')}
                </div>
                <textarea
                  rows={3}
                  readOnly={!editMode}
                  value={usageMarks}
                  onChange={(e) => {
                    setUsageMarks(e.target.value);
                    handleMarkEdited('usageMarks');
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-white"
                />
              </div>

              <div className="lg:col-span-2 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs text-zinc-400">Descrição comercial</label>
                  {renderProvenanceBadge('commercialDescription')}
                </div>
                <textarea
                  rows={4}
                  readOnly={!editMode}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    handleMarkEdited('commercialDescription');
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white leading-relaxed"
                />
              </div>

              <div className="lg:col-span-2 space-y-1.5">
                <label className="text-xs text-zinc-400">Resumo de especificações técnicas</label>
                <textarea
                  rows={2}
                  readOnly={!editMode}
                  value={specs}
                  onChange={(e) => setSpecs(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 font-mono"
                />
              </div>
            </div>

            {/* Comercial: Preço, Estoque, Flags */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-zinc-800/80 items-end">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Preço à vista (R$) · padrão R$ 3.000,00
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={price}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPrice(val);
                    const num = Number(val);
                    if (num > 0 && num !== DEFAULT_PRODUCT_PRICE_BRL) {
                      setIsProvisionalPrice(false);
                    }
                  }}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Estoque (qtd)</label>
                <input
                  type="number"
                  min={0}
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-zinc-950 border border-zinc-800 text-sm text-white tabular-nums"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300 pb-2">
                <input
                  type="checkbox"
                  checked={showPrice}
                  onChange={(e) => setShowPrice(e.target.checked)}
                />
                Exibir preço
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300 pb-2">
                <input
                  type="checkbox"
                  checked={isProvisionalPrice}
                  onChange={(e) => setIsProvisionalPrice(e.target.checked)}
                />
                Preço provisório
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300 pb-2">
                <input
                  type="checkbox"
                  checked={available}
                  onChange={(e) => setAvailable(e.target.checked)}
                />
                Disponível no showroom
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                />
                Destacar na Home
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                <input
                  type="checkbox"
                  checked={isRareOrVintage}
                  onChange={(e) => setIsRareOrVintage(e.target.checked)}
                />
                Peça rara / vintage
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
