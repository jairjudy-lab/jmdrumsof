import type { ContentCategory, PartZone, ServiceOrderStatus } from '@/src/types/domain';

export const STORE_INFO = {
  companyName: 'JM Drums ABC',
  tradeName: 'JM DRUMS',
  platformName: 'JM DRUMS 360°',
  phone: '(11) 94748-3998',
  whatsappNumber: '5511947483998',
  address: 'Rua Biguá, 130, Santa Maria, São Caetano do Sul, SP, CEP 09560-300',
  shortAddress: 'Rua Biguá, 130 · Santa Maria · São Caetano do Sul, SP',
  instagramUrl: 'https://www.instagram.com/jmdrumsabc/',
  instagramHandle: '@jmdrumsabc',
  storeHours: 'Seg a Sex 9h30–18h30 · Sáb 9h30–15h',
  bootstrapAdminEmail: 'gabrielsommer00@gmail.com',
} as const;

export const DEFAULT_COMMERCIAL_CONFIG = {
  defaultPriceBRL: 3000,
  defaultPriceCents: 300000,
  maxNoInterestInstallments: 3,
  maxWithInterestInstallments: 10,
  interestRatePercent: undefined as number | undefined,
  shellPackStatus: 'sob_consulta' as const,
} as const;

export const VALIDATION_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  idMaxLength: 128,
  displayNameMaxLength: 120,
  emailMaxLength: 180,
  phoneMaxLength: 40,
  cityMaxLength: 100,
  productNameMaxLength: 160,
  brandNameMaxLength: 80,
  modelMaxLength: 120,
  descriptionMaxLength: 2500,
  specsMaxLength: 1500,
  usageMarksMaxLength: 600,
  subjectMaxLength: 160,
  messageMaxLength: 2000,
  problemMaxLength: 2000,
  desiredServiceMaxLength: 1000,
  adminNotesMaxLength: 1500,
  summaryMaxLength: 600,
  bodyMaxLength: 4000,
  urlMaxLength: 1000,
  subcategoryMaxLength: 80,
  manufacturingPeriodMaxLength: 100,
  shellMaterialMaxLength: 200,
  hardwareAndAccessoriesMaxLength: 600,
  finishAndColorMaxLength: 200,
  colorMaxLength: 80,
  conservationStateMaxLength: 80,
  originalityMaxLength: 300,
  importantNotesMaxLength: 600,
  paymentConditionsMaxLength: 300,
  componentTagMaxLength: 80,
  visualNotesMaxLength: 400,
} as const;

export const IMAGE_COMPONENT_TAGS = [
  'Vista geral do kit',
  'Bumbo',
  'Caixa',
  'Tons / Surdos',
  'Badge / Número de série',
  'Ferragens / Canoas / Aros',
  'Prato / Estampa',
  'Pele / Casco interno',
  'Detalhe de desgaste / Marca de uso',
  'Acessório / Pedal',
] as const;

export const SERVICE_ORDER_STATUSES: ServiceOrderStatus[] = [
  'Solicitação recebida',
  'Em análise',
  'Orçamento preparado',
  'Aguardando aprovação',
  'Serviço aprovado',
  'Em manutenção',
  'Finalizado',
  'Disponível para retirada',
  'Entregue',
  'Cancelado',
];

export const CONTENT_CATEGORIES: ContentCategory[] = [
  'Demonstrações de baterias',
  'Comparações de sonoridade',
  'Apresentação de produtos',
  'Demonstrações de pratos',
  'Dicas de manutenção',
  'Instrumentos vintage',
  'Novidades',
];

export const PART_ZONES: {
  id: PartZone;
  label: string;
  description: string;
  categoryHint: string;
}[] = [
  {
    id: 'bumbo',
    label: 'Bumbo',
    description: 'Cascos de 18" a 24", aros de madeira ou aço, peles de resposta e batedeiras.',
    categoryHint: 'Baterias completas',
  },
  {
    id: 'caixa',
    label: 'Caixa',
    description: 'Caixas em maple, birch, aço, latão e alumínio de 10" a 14".',
    categoryHint: 'Caixas',
  },
  {
    id: 'tons',
    label: 'Tons',
    description: 'Rack toms de 8" a 13", sistemas de suspensão e holders.',
    categoryHint: 'Baterias completas',
  },
  {
    id: 'surdos',
    label: 'Surdos',
    description: 'Floor toms de 14" a 18", pés de borracha e fixadores.',
    categoryHint: 'Baterias completas',
  },
  {
    id: 'aros',
    label: 'Aros',
    description: 'Aros Triple Flanged 1.6mm/2.3mm, Die-Cast e aros de madeira.',
    categoryHint: 'Peças de reposição',
  },
  {
    id: 'peles',
    label: 'Peles',
    description: 'Peles porosas, hidráulicas, filme duplo, resposta e batedeiras.',
    categoryHint: 'Peles',
  },
  {
    id: 'canecas',
    label: 'Canecas',
    description: 'Canoas individuais e duplas, buchas internas e parafusos de afinação.',
    categoryHint: 'Peças de reposição',
  },
  {
    id: 'esteiras',
    label: 'Esteiras',
    description: 'Esteiras de aço carbono e bronze de 16 a 42 fios, fitas e automáticos.',
    categoryHint: 'Peças de reposição',
  },
  {
    id: 'pes',
    label: 'Pés',
    description: 'Pés de bumbo telescópicos, esporas retráteis e pés de surdo.',
    categoryHint: 'Peças de reposição',
  },
  {
    id: 'ferragens',
    label: 'Ferragens',
    description: 'Estantes girafa, retas, máquinas de chimbal, clamps e racks.',
    categoryHint: 'Ferragens',
  },
  {
    id: 'pedais',
    label: 'Pedais',
    description: 'Pedais simples e duplos com tração por corrente, fita ou direct drive.',
    categoryHint: 'Pedais',
  },
  {
    id: 'pratos',
    label: 'Pratos',
    description: 'Hi-hats, crashes, rides, splashes e chinas em liga B8, B10 e B20.',
    categoryHint: 'Pratos',
  },
];

export const INITIAL_CATEGORIES = [
  { id: 'cat-baterias-acusticas', name: 'Baterias acústicas', slug: 'baterias-acusticas', order: 1 },
  { id: 'cat-bateria-acustica-vintage', name: 'Bateria acústica vintage', slug: 'bateria-acustica-vintage', order: 2 },
  { id: 'cat-baterias-completas', name: 'Baterias completas', slug: 'baterias-completas', order: 3 },
  { id: 'cat-baterias-novas', name: 'Baterias novas', slug: 'baterias-novas', order: 4 },
  { id: 'cat-baterias-usadas', name: 'Baterias usadas', slug: 'baterias-usadas', order: 5 },
  { id: 'cat-baterias-vintage', name: 'Baterias vintage', slug: 'baterias-vintage', order: 6 },
  { id: 'cat-caixas', name: 'Caixas', slug: 'caixas', order: 7 },
  { id: 'cat-pratos', name: 'Pratos', slug: 'pratos', order: 8 },
  { id: 'cat-peles', name: 'Peles', slug: 'peles', order: 9 },
  { id: 'cat-ferragens', name: 'Ferragens', slug: 'ferragens', order: 10 },
  { id: 'cat-pedais', name: 'Pedais', slug: 'pedais', order: 11 },
  { id: 'cat-estantes', name: 'Estantes', slug: 'estantes', order: 12 },
  { id: 'cat-acessorios', name: 'Acessórios', slug: 'acessorios', order: 13 },
  { id: 'cat-pecas-reposicao', name: 'Peças de reposição', slug: 'pecas-de-reposicao', order: 14 },
];

export const INITIAL_BRANDS = [
  { id: 'brand-pearl', name: 'Pearl', slug: 'pearl', origin: 'Japão' },
  { id: 'brand-odery', name: 'Odery', slug: 'odery', origin: 'Brasil' },
  { id: 'brand-gope', name: 'Gope', slug: 'gope', origin: 'Brasil' },
  { id: 'brand-ludwig', name: 'Ludwig', slug: 'ludwig', origin: 'EUA' },
  { id: 'brand-primor-drums', name: 'Primor Drums', slug: 'primor-drums', origin: 'Brasil (Vintage)' },
  { id: 'brand-tama', name: 'Tama', slug: 'tama', origin: 'Japão' },
  { id: 'brand-mapex', name: 'Mapex', slug: 'mapex', origin: 'Taiwan' },
  { id: 'brand-pinguim', name: 'Pinguim', slug: 'pinguim', origin: 'Brasil (Vintage)' },
  { id: 'brand-orion', name: 'Orion', slug: 'orion', origin: 'Brasil' },
];
