export type UserRole = 'cliente' | 'funcionario' | 'administrador';

export type ProductCondition = 'Novo' | 'Seminovo' | 'Vintage';

export type PartZone =
  | 'bumbo'
  | 'caixa'
  | 'tons'
  | 'surdos'
  | 'aros'
  | 'peles'
  | 'canecas'
  | 'esteiras'
  | 'pes'
  | 'ferragens'
  | 'pedais'
  | 'pratos'
  | 'geral';

export type QuoteStatus =
  | 'Recebido'
  | 'Em análise'
  | 'Respondido'
  | 'Aprovado'
  | 'Fechado'
  | 'Cancelado';

export type ServiceOrderStatus =
  | 'Solicitação recebida'
  | 'Em análise'
  | 'Orçamento preparado'
  | 'Aguardando aprovação'
  | 'Serviço aprovado'
  | 'Em manutenção'
  | 'Finalizado'
  | 'Disponível para retirada'
  | 'Entregue'
  | 'Cancelado';

export type ContentCategory =
  | 'Demonstrações de baterias'
  | 'Comparações de sonoridade'
  | 'Apresentação de produtos'
  | 'Demonstrações de pratos'
  | 'Dicas de manutenção'
  | 'Instrumentos vintage'
  | 'Novidades';

export interface HistoryEntry {
  status: string;
  note: string;
  actorName: string;
  timestamp: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  city?: string;
  role: UserRole;
  active: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface RoleAssignment {
  uid: string;
  email: string;
  role: UserRole;
  permissions: string[];
  updatedBy: string;
  updatedAt: unknown;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  order: number;
  active: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface Brand {
  id: string;
  name: string;
  slug: string;
  origin?: string;
  active: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export type PublicationStatus = 'rascunho' | 'revisao' | 'publicado';

export type CommercialStatus = 'Disponível' | 'Reservado' | 'Vendido';

export type PurchaseConfigurationType = 'complete' | 'shell_pack';

export type DataSourceTag =
  | 'ficha_tecnica'
  | 'inferido_foto'
  | 'cruzado'
  | 'editado_admin'
  | 'nao_informado';

export interface ComponentMeasurement {
  component: string;
  diameter: string;
  depth: string;
  notes?: string;
}

export interface ProductImageMetadata {
  url: string;
  componentTag: string;
  visualNotes?: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductVideo {
  id?: string;
  url: string;
  title: string;
  posterUrl?: string;
  mimeType?: string;
  sortOrder?: number;
  positionInGallery?: number;
  autoplayWhenVisible?: boolean;
  mutedByDefault?: boolean;
  loop?: boolean;
  notes?: string;
}

export interface FieldProvenanceEntry {
  source: DataSourceTag;
  note?: string;
}

export interface SmartImageAnalysis {
  index: number;
  componentTag: string;
  visualNotes: string;
  recommendedPrimary: boolean;
}

export interface SmartMissingField {
  field: string;
  reason: string;
}

export interface SmartDivergence {
  field: string;
  sheetValue: string;
  visualObservation: string;
  severity: 'alta' | 'media' | 'baixa' | string;
  note: string;
}

export interface SmartCatalogAnalysis {
  name: string;
  brandName: string;
  model: string;
  manufacturingPeriod: string;
  yearKnown: boolean;
  year?: number;
  categoryName: string;
  subcategory: string;
  condition: ProductCondition;
  partZone: PartZone;
  shellMaterial: string;
  componentMeasurements: ComponentMeasurement[];
  hardwareAndAccessories: string;
  finishAndColor: string;
  color?: string;
  conservationState?: string;
  originality: string;
  importantNotes?: string;
  usageMarks: string;
  isRareOrVintage: boolean;
  commercialDescription: string;
  specsSummary: string;
  suggestedStockQty: number;
  imageAnalyses: SmartImageAnalysis[];
  missingFields: SmartMissingField[];
  divergences: SmartDivergence[];
  fieldProvenance: Record<string, FieldProvenanceEntry>;
}

export interface Product {
  id: string;
  name: string;
  brandId: string;
  brandName: string;
  model: string;
  categoryId: string;
  categoryName: string;
  subcategory?: string;
  condition: ProductCondition;
  manufacturingPeriod?: string;
  yearKnown: boolean;
  year?: number;
  shellMaterial?: string;
  componentMeasurements?: ComponentMeasurement[];
  hardwareAndAccessories?: string;
  finishAndColor?: string;
  color?: string;
  conservationState?: string;
  originality?: string;
  importantNotes?: string;
  usageMarks?: string;
  isRareOrVintage: boolean;
  partZone: PartZone;
  description: string;
  specs?: string;
  price: number;
  priceCents?: number;
  defaultPrice?: number;
  defaultPriceCents?: number;
  completePrice?: number;
  completePriceCents?: number;
  shellPackPrice?: number;
  shellPackPriceCents?: number;
  promotionalPrice?: number;
  promotionalPriceCents?: number;
  paymentConditions?: string;
  supportsShellPack?: boolean;
  purchaseConfigurations?: PurchaseConfigurationType[];
  maxNoInterestInstallments?: number;
  maxWithInterestInstallments?: number;
  interestRatePercent?: number;
  isProvisionalPrice?: boolean;
  commercialUpdatedAt?: string;
  whatsappCompleteMessage?: string;
  whatsappShellPackMessage?: string;
  commercialStatus?: CommercialStatus;
  showPrice: boolean;
  stockQty: number;
  available: boolean;
  publicationStatus?: PublicationStatus;
  active: boolean;
  featured: boolean;
  isDemo: boolean;
  viewsCount: number;
  imageUrls: string[];
  imageMetadata?: ProductImageMetadata[];
  videos?: ProductVideo[];
  fieldProvenance?: Record<string, FieldProvenanceEntry>;
  createdAt: unknown;
  updatedAt: unknown;
  updatedBy: string;
}

export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  alt?: string;
  componentTag?: string;
  visualNotes?: string;
  isPrimary: boolean;
  sortOrder: number;
  uploadedBy: string;
  createdAt: unknown;
}

export interface InventoryItem {
  id: string;
  productId: string;
  sku: string;
  quantity: number;
  minStock: number;
  location?: string;
  updatedAt: unknown;
  updatedBy: string;
}

export interface Quote {
  id: string;
  protocol: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  productId?: string;
  productName?: string;
  subject: string;
  message: string;
  status: QuoteStatus;
  quotedValue?: number;
  adminNotes?: string;
  history: HistoryEntry[];
  createdAt: unknown;
  updatedAt: unknown;
  updatedBy: string;
}

export interface ServiceOrder {
  id: string;
  protocol: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  instrumentType: string;
  brandModel?: string;
  problemDescription: string;
  desiredService: string;
  imageUrls: string[];
  status: ServiceOrderStatus;
  estimatedValue?: number;
  workPerformed?: string;
  technicianNotes?: string;
  history: HistoryEntry[];
  createdAt: unknown;
  updatedAt: unknown;
  updatedBy: string;
}

export interface ServiceImage {
  id: string;
  serviceOrderId: string;
  url: string;
  stage: 'entrada' | 'diagnostico' | 'execucao' | 'finalizado';
  uploadedBy: string;
  createdAt: unknown;
}

export interface Favorite {
  id: string;
  userId: string;
  productId: string;
  createdAt: unknown;
}

export interface Order {
  id: string;
  protocol: string;
  userId: string;
  items: { productId: string; name: string; qty: number; price: number }[];
  totalValue: number;
  status: 'Registrado' | 'Confirmado' | 'Pronto para retirada' | 'Entregue' | 'Cancelado';
  notes?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaRoute?: string;
  imageUrl?: string;
  active: boolean;
  sortOrder: number;
  isDemo: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ContentPost {
  id: string;
  title: string;
  category: ContentCategory;
  summary: string;
  body?: string;
  videoUrl?: string;
  thumbnailUrl?: string;
  featured: boolean;
  active: boolean;
  isDemo: boolean;
  createdAt: unknown;
  updatedAt: unknown;
  updatedBy: string;
}

export interface StoreSettings {
  id: string;
  companyName: string;
  tradeName: string;
  phone: string;
  whatsappNumber: string;
  address: string;
  instagramUrl: string;
  storeHours?: string;
  transactionalCommerceEnabled: boolean;
  updatedAt: unknown;
  updatedBy: string;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  actorRole: 'funcionario' | 'administrador';
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  createdAt: unknown;
}
