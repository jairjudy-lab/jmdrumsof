import type {
  CommercialStatus,
  Product,
  ProductVideo,
  PurchaseConfigurationType,
  SmartCatalogAnalysis,
} from '@/src/types/domain';
import {
  DEFAULT_MAX_NO_INTEREST_INSTALLMENTS,
  DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS,
  DEFAULT_PRODUCT_PRICE_BRL,
  DEFAULT_PRODUCT_PRICE_CENTS,
  isProductShellPackCompatible,
  reaisToCents,
} from '@/src/utils/pricing';

export interface StagedPhotoSpec {
  url: string;
  componentTag: string;
  visualNotes: string;
  isPrimary: boolean;
  resolutionLabel: string;
}

export interface StagedCommercialPricing {
  price: number;
  completePrice?: number;
  shellPackPrice?: number;
  showPrice: boolean;
  commercialStatus?: CommercialStatus;
  available?: boolean;
  supportsShellPack?: boolean;
  purchaseConfigurations?: PurchaseConfigurationType[];
  maxNoInterestInstallments?: number;
  maxWithInterestInstallments?: number;
  interestRatePercent?: number;
  paymentConditions?: string;
  whatsappCompleteMessage?: string;
  whatsappShellPackMessage?: string;
}

export interface StagedSmartCatalogDraft {
  stagedKey: string;
  suggestedProductId: string;
  suggestedBrandId: string;
  suggestedCategoryId: string;
  technicalSheet: string;
  photos: StagedPhotoSpec[];
  videos?: ProductVideo[];
  analysis: SmartCatalogAnalysis;
  commercialPricing?: StagedCommercialPricing;
}

export const PENDING_LUDWIG_METALLIC_GREEN_STAGE: StagedSmartCatalogDraft = {
  stagedKey: 'ludwig-metallic-green-1990s',
  suggestedProductId: 'prod-ludwig-metallic-green',
  suggestedBrandId: 'brand-ludwig',
  suggestedCategoryId: 'cat-baterias-acusticas',
  technicalSheet: `IDENTIFICAÇÃO
- Marca: Ludwig
- Modelo: Não informado
- Período: Década de 1990
- Categoria: Baterias acústicas
- Subcategoria: Bateria Acústica 5 Peças
- Construção dos cascos: Basswood

CONFIGURAÇÃO E MEDIDAS
- Bumbo: 22" (diâmetro)
- Caixa: 14" x 5"
- Tom 1: 12" (diâmetro)
- Tom 2: 13" (diâmetro)
- Surdo: 16" (diâmetro)

FERRAGENS E COMPONENTES
- Garras e presilhas: Originais de fábrica
- Holder e suportes: Originais da marca
- Canecas: Redondas
- Pés do bumbo: Retráteis
- Aros: Metal

ACABAMENTO
- Tipo: Revestimento especial
- Cor: Verde
- Identificação do acabamento: Metallic Green

ORIGINALIDADE E CONSERVAÇÃO
- Originalidade: Totalmente original
- Conservação: Boa`,
  photos: [
    {
      url: '/assets/aistudio/Screenshot_20261203-203019_295b0be2.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Imagem principal (foto 1 de 10 enviada na solicitação): vista frontal completa da Ludwig Metallic Green montada no showroom JM Drums ABC, com bumbo (pele Ludwig U.S.A), dois tons, surdo, caixa correspondente e ferragens.',
      isPrimary: true,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-203025_bcf75543.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Foto 3 de 10: ângulo frontal 3/4 exibindo o conjunto completo em acabamento Metallic Green, pés retráteis do bumbo e estantes.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-203022_4850ab3d.png',
      componentTag: 'Bumbo',
      visualNotes:
        'Foto 2 de 10: plano frontal aproximado do bumbo com pele Ludwig U.S.A, garras originais, holder duplo e tons montados.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-203027_30157d28.png',
      componentTag: 'Ferragens / Canoas / Aros',
      visualNotes:
        'Foto 5 de 10: vista superior aproximada destacando o tom holder original da marca, badges Ludwig nos cascos, canecas e garras do bumbo.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-203034_76939518.png',
      componentTag: 'Caixa',
      visualNotes:
        'Foto 9 de 10: ângulo direito evidenciando a caixa 14" x 5" no mesmo revestimento Metallic Green com badge Ludwig e aros de metal.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
  ],
  analysis: {
    name: 'Ludwig Metallic Green — Bateria Acústica 5 Peças',
    brandName: 'Ludwig',
    model: 'Não informado',
    manufacturingPeriod: 'Década de 1990',
    yearKnown: false,
    categoryName: 'Baterias acústicas',
    subcategory: 'Bateria Acústica 5 Peças',
    condition: 'Vintage',
    partZone: 'bumbo',
    shellMaterial: 'Basswood',
    componentMeasurements: [
      {
        component: 'Bumbo',
        diameter: '22"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada) · Pés retráteis',
      },
      {
        component: 'Caixa',
        diameter: '14"',
        depth: '5"',
        notes: 'Aros de metal · Acabamento Metallic Green correspondente',
      },
      {
        component: 'Tom 1',
        diameter: '12"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada)',
      },
      {
        component: 'Tom 2',
        diameter: '13"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada)',
      },
      {
        component: 'Surdo',
        diameter: '16"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada)',
      },
    ],
    hardwareAndAccessories:
      'Garras e presilhas: Originais de fábrica · Holder e suportes: Originais da marca · Canecas: Redondas · Pés do bumbo: Retráteis · Aros: Metal.',
    finishAndColor: 'Revestimento especial (Metallic Green)',
    color: 'Verde',
    conservationState: 'Boa',
    originality: 'Totalmente original',
    importantNotes: 'Identificação do acabamento: Metallic Green.',
    usageMarks: 'Conservação boa declarada para instrumento da década de 1990.',
    isRareOrVintage: true,
    commercialDescription:
      'Bateria acústica Ludwig da década de 1990 com cascos em Basswood e revestimento especial na cor verde com identificação de acabamento Metallic Green. Em configuração de 5 peças (bumbo 22", toms 12" e 13", surdo 16" e caixa 14" x 5"), preserva garras, presilhas, holder e suportes originais da marca, canecas redondas, pés de bumbo retráteis e aros de metal, totalmente original e em boa conservação.',
    specsSummary:
      'Marca: Ludwig · Modelo: Não informado · Período: Década de 1990 · Categoria: Baterias acústicas · Cascos: Basswood · Medidas: Bumbo 22", Caixa 14" x 5", Tom 1 12", Tom 2 13", Surdo 16" · Ferragens: Garras e presilhas originais de fábrica, holder e suportes originais da marca, canecas redondas, pés retráteis, aros de metal · Acabamento: Revestimento especial Verde (Metallic Green) · Originalidade: Totalmente original · Conservação: Boa.',
    suggestedStockQty: 1,
    imageAnalyses: [
      {
        index: 0,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Vista frontal completa da Ludwig Metallic Green (foto 1 de 10, principal).',
        recommendedPrimary: true,
      },
      {
        index: 1,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Ângulo frontal 3/4 com visão ampla do kit e estantes (foto 3 de 10).',
        recommendedPrimary: false,
      },
      {
        index: 2,
        componentTag: 'Bumbo',
        visualNotes: 'Plano frontal aproximado do bumbo e pele Ludwig U.S.A (foto 2 de 10).',
        recommendedPrimary: false,
      },
      {
        index: 3,
        componentTag: 'Ferragens / Canoas / Aros',
        visualNotes: 'Detalhe superior do tom holder, badges Ludwig e garras (foto 5 de 10).',
        recommendedPrimary: false,
      },
      {
        index: 4,
        componentTag: 'Caixa',
        visualNotes: 'Detalhe lateral direito com caixa 14" x 5" Metallic Green (foto 9 de 10).',
        recommendedPrimary: false,
      },
    ],
    missingFields: [
      {
        field: 'Modelo',
        reason: 'Informado explicitamente como "Não informado" pelo administrador.',
      },
      {
        field: 'Profundidade de bumbo, tons e surdo',
        reason: 'Apenas os diâmetros (22", 12", 13" e 16") foram informados; mantidos sem estimativa.',
      },
    ],
    divergences: [],
    fieldProvenance: {
      name: {
        source: 'ficha_tecnica',
        note: 'Nome estruturado preservando a nomenclatura Metallic Green sem inventar modelo ou linha.',
      },
      brandName: {
        source: 'cruzado',
        note: 'Marca Ludwig confirmada na ficha técnica, nos badges dos cascos e na pele frontal.',
      },
      model: {
        source: 'nao_informado',
        note: 'Modelo explicitamente não informado.',
      },
      manufacturingPeriod: {
        source: 'ficha_tecnica',
        note: 'Década de 1990 informada na ficha técnica.',
      },
      categoryName: {
        source: 'ficha_tecnica',
        note: 'Baterias acústicas.',
      },
      shellMaterial: {
        source: 'ficha_tecnica',
        note: 'Basswood informado na ficha técnica.',
      },
      componentMeasurements: {
        source: 'ficha_tecnica',
        note: 'Diâmetros 22", 12", 13", 16" e caixa 14" x 5" preservados sem estimar profundidades ausentes.',
      },
      hardwareAndAccessories: {
        source: 'cruzado',
        note: 'Garras/presilhas originais de fábrica, holder e suportes da marca, canecas redondas, pés retráteis e aros de metal.',
      },
      finishAndColor: {
        source: 'cruzado',
        note: 'Revestimento especial na cor Verde identificado como Metallic Green, compatível com as fotos.',
      },
      originality: {
        source: 'ficha_tecnica',
        note: 'Totalmente original conforme ficha técnica.',
      },
      condition: {
        source: 'ficha_tecnica',
        note: 'Conservação boa informada na ficha técnica.',
      },
      usageMarks: {
        source: 'ficha_tecnica',
        note: 'Conservação boa.',
      },
      commercialDescription: {
        source: 'ficha_tecnica',
        note: 'Descrição comercial curta baseada exclusivamente nos dados documentados.',
      },
    },
  },
  commercialPricing: {
    price: 4500,
    completePrice: 4500,
    showPrice: true,
    commercialStatus: 'Disponível',
    available: true,
    supportsShellPack: true,
    purchaseConfigurations: ['complete', 'shell_pack'],
    maxNoInterestInstallments: 3,
    maxWithInterestInstallments: 10,
    paymentConditions:
      'À vista R$ 4.500,00 · Em até 3x sem juros · Ou em até 10x com acréscimo de juros',
    whatsappCompleteMessage:
      'Olá! Estou acessando o catálogo da JM DRUMS ABC e tenho interesse na bateria Ludwig Metallic Green anos 90 completa, anunciada por R$ 4.500,00 à vista. Gostaria de consultar a disponibilidade e as condições de pagamento.',
    whatsappShellPackMessage:
      'Olá! Estou acessando o catálogo da JM DRUMS ABC e gostaria de consultar o valor da bateria Ludwig Metallic Green anos 90 na configuração Shell Pack, somente os tambores, e suas condições de pagamento.',
  },
};

export const PENDING_GOPE_VINTAGE_1970_STAGE: StagedSmartCatalogDraft = {
  stagedKey: 'gope-vintage-1970-amarelo',
  suggestedProductId: 'prod-gope-vintage-1970-amarelo',
  suggestedBrandId: 'brand-gope',
  suggestedCategoryId: 'cat-baterias-acusticas',
  technicalSheet: `IDENTIFICAÇÃO
- Marca: Gope
- Modelo: Não informado
- Período: Década de 1970
- Categoria: Bateria acústica vintage
- Subcategoria: Baterias acústicas · 5 Peças
- Construção dos cascos: Mogno

CONFIGURAÇÃO E MEDIDAS
- Bumbo: 22" (diâmetro)
- Caixa: 14" x 5,5"
- Tom 1: 12" (diâmetro)
- Tom 2: 13" (diâmetro)
- Surdo: 16" (diâmetro)

FERRAGENS E COMPONENTES
- Garras e presilhas: Originais de fábrica
- Holder e suportes: Originais da marca
- Canecas: Redondas
- Pés do bumbo: Saída lateral reta
- Aros: Vintage

ACABAMENTO
- Tipo: Revestimento especial
- Cor: Amarelo

ORIGINALIDADE E CONSERVAÇÃO
- Originalidade: Totalmente original
- Conservação: Regular`,
  photos: [
    {
      url: '/assets/aistudio/Screenshot_20261203-202030_c3f58d28.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Imagem principal (foto 2 de 8 enviada na solicitação): vista frontal ampla da Gope vintage em revestimento especial amarelo no showroom JM Drums ABC.',
      isPrimary: true,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-202037_1eb21302.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Foto 5 de 8: ângulo frontal esquerdo exibindo bumbo com pele GOPE, pés de saída lateral reta, dois tons, surdo, caixa metálica e máquina de chimbal.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-202040_70eeadd5.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Foto 7 de 8: ângulo frontal direito destacando o conjunto completo, garras originais e aros vintage.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-202033_b1ed3407.png',
      componentTag: 'Tons / Surdos',
      visualNotes:
        'Foto 3 de 8: ângulo superior direito destacando os tons montados no holder original, caixa metálica e revestimento especial amarelo.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-202034_d15a6029.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Foto 4 de 8: vista superior 3/4 mostrando surdo, tons, braços do holder e garras originais do bumbo.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-202039_1f01c163.png',
      componentTag: 'Ferragens / Canoas / Aros',
      visualNotes:
        'Foto 6 de 8: detalhe aproximado dos cascos em revestimento especial amarelo, ferragens originais, aros vintage e caixa.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-202042_ad015c2b.png',
      componentTag: 'Bumbo',
      visualNotes:
        'Foto 8 de 8: aproximação da base do holder duplo no bumbo, garras, presilhas originais e canecas.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
  ],
  analysis: {
    name: 'Gope Vintage 1970 — Bateria Acústica 5 Peças (Amarelo)',
    brandName: 'Gope',
    model: 'Não informado',
    manufacturingPeriod: 'Década de 1970',
    yearKnown: false,
    categoryName: 'Baterias acústicas',
    subcategory: 'Bateria acústica vintage · 5 Peças',
    condition: 'Vintage',
    partZone: 'bumbo',
    shellMaterial: 'Mogno',
    componentMeasurements: [
      {
        component: 'Bumbo',
        diameter: '22"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada) · Pés saída lateral reta',
      },
      {
        component: 'Caixa',
        diameter: '14"',
        depth: '5,5"',
        notes: 'Aros vintage',
      },
      {
        component: 'Tom 1',
        diameter: '12"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada)',
      },
      {
        component: 'Tom 2',
        diameter: '13"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada)',
      },
      {
        component: 'Surdo',
        diameter: '16"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada)',
      },
    ],
    hardwareAndAccessories:
      'Garras e presilhas: Originais de fábrica · Holder e suportes: Originais da marca · Canecas: Redondas · Pés do bumbo: Saída lateral reta · Aros: Vintage.',
    finishAndColor: 'Revestimento especial',
    color: 'Amarelo',
    conservationState: 'Regular',
    originality: 'Totalmente original',
    importantNotes:
      'Conservação regular declarada na ficha técnica (sem atenuações). Conferência visual opcional: nas fotografias anexadas, as canecas apresentam desenho clássico estriado/afilado de época e os cascos exibem selos JM Drums ABC, mantendo integralmente os dados documentados para Gope Vintage (Década de 1970).',
    usageMarks:
      'Conservação: Regular. Instrumento vintage da década de 1970 com sinais normais do tempo e uso preservados de forma transparente.',
    isRareOrVintage: true,
    commercialDescription:
      'Bateria acústica vintage Gope da década de 1970, construída em cascos de mogno com revestimento especial na cor amarela. Configuração de 5 peças (bumbo 22", toms 12" e 13", surdo 16" e caixa 14" x 5,5") totalmente original, equipada com garras, presilhas, holder e suportes originais da marca, canecas redondas, pés de bumbo com saída lateral reta e aros vintage, em estado de conservação regular.',
    specsSummary:
      'Marca: Gope · Modelo: Não informado · Período: Década de 1970 · Categoria: Bateria acústica vintage (Baterias acústicas) · Cascos: Mogno · Medidas: Bumbo 22", Caixa 14" x 5,5", Tom 1 12", Tom 2 13", Surdo 16" · Ferragens: Garras e presilhas originais de fábrica, holder e suportes originais da marca, canecas redondas, pés saída lateral reta, aros vintage · Acabamento: Revestimento especial Amarelo · Originalidade: Totalmente original · Conservação: Regular.',
    suggestedStockQty: 1,
    imageAnalyses: [
      {
        index: 0,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Vista frontal ampla enviada na solicitação (foto 2 de 8, principal).',
        recommendedPrimary: true,
      },
      {
        index: 1,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Ângulo frontal esquerdo com pele GOPE e caixa metálica (foto 5 de 8).',
        recommendedPrimary: false,
      },
      {
        index: 2,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Ângulo frontal direito com kit completo montado (foto 7 de 8).',
        recommendedPrimary: false,
      },
      {
        index: 3,
        componentTag: 'Tons / Surdos',
        visualNotes: 'Ângulo superior direito destacando tons e revestimento amarelo (foto 3 de 8).',
        recommendedPrimary: false,
      },
      {
        index: 4,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Vista superior 3/4 com surdo, tons e ferragens (foto 4 de 8).',
        recommendedPrimary: false,
      },
      {
        index: 5,
        componentTag: 'Ferragens / Canoas / Aros',
        visualNotes: 'Detalhe de acabamento, canecas e aros vintage (foto 6 de 8).',
        recommendedPrimary: false,
      },
      {
        index: 6,
        componentTag: 'Bumbo',
        visualNotes: 'Aproximação da base do holder duplo e garras no bumbo (foto 8 de 8).',
        recommendedPrimary: false,
      },
    ],
    missingFields: [
      {
        field: 'Modelo',
        reason: 'Informado explicitamente como "Não informado" pelo administrador.',
      },
      {
        field: 'Profundidade de bumbo, tons e surdo',
        reason: 'Apenas os diâmetros (22", 12", 13" e 16") foram informados; mantidos sem estimativa.',
      },
      {
        field: 'Preço de venda (R$)',
        reason: 'Valor editável em aberto ("Valor sob consulta") até definição administrativa.',
      },
    ],
    divergences: [
      {
        field: 'Perfil visual das canecas e selos nos cascos',
        sheetValue: 'Canecas: Redondas · Totalmente original',
        visualObservation:
          'As fotos em detalhe mostram canecas clássicas de perfil estriado/afilado e selos JM Drums ABC aplicados nos tambores.',
        severity: 'media',
        note: 'Ficha técnica original mantida integralmente conforme informado pelo administrador.',
      },
    ],
    fieldProvenance: {
      name: {
        source: 'ficha_tecnica',
        note: 'Nome estruturado sem inventar modelo ou linha de fabricação.',
      },
      brandName: {
        source: 'ficha_tecnica',
        note: 'Gope confirmada na ficha técnica e na pele frontal do bumbo.',
      },
      model: {
        source: 'nao_informado',
        note: 'Modelo explicitamente não informado.',
      },
      manufacturingPeriod: {
        source: 'ficha_tecnica',
        note: 'Década de 1970 informada na ficha técnica.',
      },
      categoryName: {
        source: 'ficha_tecnica',
        note: 'Categoria Bateria acústica vintage vinculada em Baterias acústicas.',
      },
      shellMaterial: {
        source: 'ficha_tecnica',
        note: 'Mogno informado na ficha técnica.',
      },
      componentMeasurements: {
        source: 'ficha_tecnica',
        note: 'Diâmetros 22", 12", 13", 16" e caixa 14" x 5,5" preservados exatamente sem estimar profundidades ausentes.',
      },
      hardwareAndAccessories: {
        source: 'ficha_tecnica',
        note: 'Garras e presilhas originais, holder/suportes da marca, canecas redondas, pés saída lateral reta e aros vintage.',
      },
      finishAndColor: {
        source: 'cruzado',
        note: 'Revestimento especial Amarelo confirmado nas 7 fotografias anexadas.',
      },
      originality: {
        source: 'ficha_tecnica',
        note: 'Totalmente original conforme ficha técnica.',
      },
      condition: {
        source: 'ficha_tecnica',
        note: 'Conservação regular declarada sem atenuações.',
      },
      usageMarks: {
        source: 'ficha_tecnica',
        note: 'Conservação regular exibida diretamente.',
      },
      commercialDescription: {
        source: 'ficha_tecnica',
        note: 'Descrição curta e objetiva baseada exclusivamente nos dados documentados.',
      },
    },
  },
};

export const PENDING_MAPEX_VINTAGE_STAGE: StagedSmartCatalogDraft = {
  stagedKey: 'mapex-vintage-verde-1990s',
  suggestedProductId: 'prod-mapex-vintage-verde',
  suggestedBrandId: 'brand-mapex',
  suggestedCategoryId: 'cat-baterias-acusticas',
  technicalSheet: `IDENTIFICAÇÃO
- Marca: Mapex
- Modelo: Não informado
- Período: Década de 1990
- Categoria: Baterias acústicas
- Subcategoria: Bateria Acústica 5 Peças
- Construção dos cascos: Basswood

CONFIGURAÇÃO E MEDIDAS
- Bumbo: 22" (diâmetro)
- Caixa: 14" x 5,5"
- Tom 1: 12" (diâmetro)
- Tom 2: 13" (diâmetro)
- Surdo: 16" (diâmetro)

FERRAGENS E COMPONENTES
- Garras e presilhas: Originais de fábrica
- Holder e suportes: Originais da marca Mapex
- Canecas: Retangulares
- Pés do bumbo: Retráteis
- Aros: Metal

ACABAMENTO
- Tipo: Laqueado
- Cor: Verde

ORIGINALIDADE E CONSERVAÇÃO
- Originalidade: Totalmente original
- Conservação: Muito boa`,
  photos: [
    {
      url: '/assets/aistudio/Screenshot_20261203-200138_bdd422de.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Imagem principal (foto 1 de 6 enviada na solicitação): vista frontal ampla do conjunto completo montado no showroom JM Drums ABC.',
      isPrimary: true,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-200140_c3f115dc.png',
      componentTag: 'Ferragens / Canoas / Aros',
      visualNotes:
        'Foto 2 de 6: detalhe aproximado do tom holder duplo, tambores montados, garras do bumbo e etiqueta da loja.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-200142_4bf001c1.png',
      componentTag: 'Tons / Surdos',
      visualNotes:
        'Foto 3 de 6: ângulo frontal esquerdo destacando o surdo de chão, tons, estante de prato e pés do bumbo.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-200145_b40d90c1.png',
      componentTag: 'Caixa',
      visualNotes:
        'Foto 4 de 6: ângulo frontal direito evidenciando a caixa montada na estante, bumbo e tons superiores.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-200148_6a7ae73d.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Foto 5 de 6: vista superior frontal dos tons, surdo, bumbo e sistema de montagem no showroom.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-200149_92ab743e.png',
      componentTag: 'Bumbo',
      visualNotes:
        'Foto 6 de 6: plano frontal aproximado do bumbo, garras/presilhas, pés de apoio e base do holder.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
  ],
  analysis: {
    name: 'Mapex Vintage — Bateria Acústica 5 Peças (Laqueado Verde)',
    brandName: 'Mapex',
    model: 'Não informado',
    manufacturingPeriod: 'Década de 1990',
    yearKnown: false,
    categoryName: 'Baterias acústicas',
    subcategory: 'Bateria Acústica 5 Peças',
    condition: 'Vintage',
    partZone: 'bumbo',
    shellMaterial: 'Basswood',
    componentMeasurements: [
      {
        component: 'Bumbo',
        diameter: '22"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada) · Pés retráteis',
      },
      {
        component: 'Caixa',
        diameter: '14"',
        depth: '5,5"',
        notes: 'Aros de metal',
      },
      {
        component: 'Tom 1',
        diameter: '12"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada)',
      },
      {
        component: 'Tom 2',
        diameter: '13"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada)',
      },
      {
        component: 'Surdo',
        diameter: '16"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada)',
      },
    ],
    hardwareAndAccessories:
      'Garras e presilhas: Originais de fábrica · Holder e suportes: Originais da marca Mapex · Canecas: Retangulares · Pés do bumbo: Retráteis · Aros: Metal.',
    finishAndColor: 'Laqueado',
    color: 'Verde',
    conservationState: 'Muito boa',
    originality: 'Totalmente original',
    importantNotes:
      'Conferência visual pendente: as 6 fotografias anexadas exibem identificação visual da marca "Primor Drums" na pele frontal do bumbo e nos badges, com acabamento preto; a ficha técnica da Mapex (Década de 1990, Basswood, Laqueado Verde) foi mantida fielmente conforme os dados fornecidos até validação ou troca das fotos pelo administrador.',
    usageMarks:
      'Conservação muito boa declarada para instrumento vintage da década de 1990.',
    isRareOrVintage: true,
    commercialDescription:
      'Bateria acústica vintage Mapex da década de 1990, com cascos em Basswood e acabamento laqueado na cor verde. Em configuração clássica de 5 peças (bumbo 22", toms 12" e 13", surdo 16" e caixa 14" x 5,5"), mantém garras, presilhas, holder e suportes originais da marca Mapex, canecas retangulares, pés de bumbo retráteis e aros de metal, totalmente original e em conservação muito boa.',
    specsSummary:
      'Marca: Mapex · Modelo: Não informado · Período: Década de 1990 · Categoria: Baterias acústicas · Cascos: Basswood · Medidas: Bumbo 22", Caixa 14" x 5,5", Tom 1 12", Tom 2 13", Surdo 16" · Ferragens: Garras e presilhas originais de fábrica, holder e suportes originais da marca Mapex, canecas retangulares, pés do bumbo retráteis, aros de metal · Acabamento: Laqueado Verde · Originalidade: Totalmente original · Conservação: Muito boa.',
    suggestedStockQty: 1,
    imageAnalyses: [
      {
        index: 0,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Vista frontal ampla enviada na solicitação (foto 1 de 6, principal).',
        recommendedPrimary: true,
      },
      {
        index: 1,
        componentTag: 'Ferragens / Canoas / Aros',
        visualNotes: 'Detalhe do tom holder duplo, tambores e garras do bumbo (foto 2 de 6).',
        recommendedPrimary: false,
      },
      {
        index: 2,
        componentTag: 'Tons / Surdos',
        visualNotes: 'Ângulo frontal esquerdo destacando surdo, tons e ferragens (foto 3 de 6).',
        recommendedPrimary: false,
      },
      {
        index: 3,
        componentTag: 'Caixa',
        visualNotes: 'Ângulo frontal direito com caixa na estante e bumbo (foto 4 de 6).',
        recommendedPrimary: false,
      },
      {
        index: 4,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Vista superior frontal dos tambores montados (foto 5 de 6).',
        recommendedPrimary: false,
      },
      {
        index: 5,
        componentTag: 'Bumbo',
        visualNotes: 'Plano frontal do bumbo, garras/presilhas e pés (foto 6 de 6).',
        recommendedPrimary: false,
      },
    ],
    missingFields: [
      {
        field: 'Modelo',
        reason: 'Informado explicitamente como "Não informado" pelo administrador.',
      },
      {
        field: 'Profundidade de bumbo, tons e surdo',
        reason: 'Apenas os diâmetros (22", 12", 13" e 16") foram informados; mantidos sem estimativa.',
      },
      {
        field: 'Preço de venda (R$)',
        reason: 'Valor editável em aberto ("Valor sob consulta") até definição administrativa.',
      },
    ],
    divergences: [
      {
        field: 'Identificação visual nas fotografias',
        sheetValue: 'Mapex (Década de 1990, Laqueado Verde)',
        visualObservation:
          'As 6 fotografias anexadas exibem pele frontal do bumbo e badges identificados como "Primor Drums" em acabamento escuro/preto.',
        severity: 'alta',
        note: 'Ficha técnica da Mapex preservada integralmente sem invenção de modelo ou profundidades; recomenda-se conferir ou substituir as fotografias no painel administrativo.',
      },
    ],
    fieldProvenance: {
      name: {
        source: 'ficha_tecnica',
        note: 'Nome estruturado sem inventar modelo ou linha, conforme ficha técnica.',
      },
      brandName: {
        source: 'ficha_tecnica',
        note: 'Marca Mapex informada pelo administrador.',
      },
      model: {
        source: 'nao_informado',
        note: 'Modelo explicitamente não informado.',
      },
      manufacturingPeriod: {
        source: 'ficha_tecnica',
        note: 'Década de 1990 informada na ficha técnica.',
      },
      categoryName: {
        source: 'ficha_tecnica',
        note: 'Baterias acústicas.',
      },
      shellMaterial: {
        source: 'ficha_tecnica',
        note: 'Basswood informado na ficha técnica.',
      },
      componentMeasurements: {
        source: 'ficha_tecnica',
        note: 'Diâmetros preservados sem estimativa de profundidades não informadas; caixa 14" x 5,5".',
      },
      hardwareAndAccessories: {
        source: 'ficha_tecnica',
        note: 'Garras e presilhas originais de fábrica, holder/suportes Mapex, canecas retangulares, pés retráteis e aros de metal.',
      },
      finishAndColor: {
        source: 'ficha_tecnica',
        note: 'Laqueado na cor Verde conforme ficha técnica.',
      },
      originality: {
        source: 'ficha_tecnica',
        note: 'Totalmente original.',
      },
      condition: {
        source: 'ficha_tecnica',
        note: 'Conservação muito boa para instrumento da década de 1990.',
      },
      usageMarks: {
        source: 'ficha_tecnica',
        note: 'Conservação muito boa.',
      },
      commercialDescription: {
        source: 'ficha_tecnica',
        note: 'Redigida exclusivamente com os dados documentados na ficha técnica.',
      },
    },
  },
};

export const PENDING_PRIMOR_DRUMS_STAGE: StagedSmartCatalogDraft = {
  stagedKey: 'primor-drums-vintage-preto-1980s',
  suggestedProductId: 'prod-primor-drums-vintage-preto',
  suggestedBrandId: 'brand-primor-drums',
  suggestedCategoryId: 'cat-baterias-acusticas',
  technicalSheet: `IDENTIFICAÇÃO
- Marca: Primor Drums
- Modelo: Não informado
- Período: Década de 1980
- Categoria: Baterias acústicas
- Subcategoria: Bateria Acústica Vintage 5 Peças
- Construção dos cascos: Mogno nacional

CONFIGURAÇÃO E MEDIDAS
- Bumbo: 22" (diâmetro)
- Caixa: 14" x 5,5"
- Tom 1: 12" (diâmetro)
- Tom 2: 13" (diâmetro)
- Surdo: 16" (diâmetro)

FERRAGENS E COMPONENTES
- Garras e presilhas: Originais de fábrica
- Holder e suportes: Originais da marca
- Canecas: Redondas
- Pés do bumbo: Saída lateral reta
- Aros: Metal

ACABAMENTO
- Tipo: Celuloide
- Cor: Preto

ORIGINALIDADE E CONSERVAÇÃO
- Originalidade: Parcialmente original
- Conservação: Muito boa`,
  photos: [
    {
      url: '/assets/aistudio/Screenshot_20261203-194829_320e0aef.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Imagem principal (foto 1 de 8 enviada na solicitação): vista frontal ampla do conjunto no showroom JM Drums ABC.',
      isPrimary: true,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-194832_cac6f888.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Foto 2 de 8: ângulo frontal direito exibindo bumbo, toms, caixa metálica e estante no showroom.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-194834_010a0396.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Foto 3 de 8: vista frontal esquerda destacando bumbo, tambores superiores, surdo e ferragens.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-194836_ea5d435a.png',
      componentTag: 'Caixa',
      visualNotes:
        'Foto 5 de 8: ângulo direito evidenciando a caixa metálica e o posicionamento dos tambores.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-194839_32115927.png',
      componentTag: 'Tons / Surdos',
      visualNotes:
        'Foto 6 de 8: vista superior frontal dos tambores, garras do bumbo e aros de metal.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-194844_63f8724e.png',
      componentTag: 'Bumbo',
      visualNotes:
        'Foto 7 de 8: plano frontal aproximado do bumbo, garras/presilhas e tambores montados.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
  ],
  analysis: {
    name: 'Primor Drums Vintage — Bateria Acústica 5 Peças (Celuloide Preto)',
    brandName: 'Primor Drums',
    model: 'Não informado',
    manufacturingPeriod: 'Década de 1980',
    yearKnown: false,
    categoryName: 'Baterias acústicas',
    subcategory: 'Bateria Acústica Vintage 5 Peças',
    condition: 'Vintage',
    partZone: 'bumbo',
    shellMaterial: 'Mogno nacional',
    componentMeasurements: [
      {
        component: 'Bumbo',
        diameter: '22"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada) · Pés saída lateral reta',
      },
      {
        component: 'Caixa',
        diameter: '14"',
        depth: '5,5"',
        notes: 'Aros de metal',
      },
      {
        component: 'Tom 1',
        diameter: '12"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada)',
      },
      {
        component: 'Tom 2',
        diameter: '13"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada)',
      },
      {
        component: 'Surdo',
        diameter: '16"',
        depth: '',
        notes: 'Diâmetro informado (profundidade não especificada)',
      },
    ],
    hardwareAndAccessories:
      'Garras e presilhas: Originais de fábrica · Holder e suportes: Originais da marca · Canecas: Redondas · Pés do bumbo: Saída lateral reta · Aros: Metal.',
    finishAndColor: 'Celuloide',
    color: 'Preto',
    conservationState: 'Muito boa',
    originality: 'Parcialmente original',
    importantNotes:
      'Conferência visual pendente: as fotografias anexadas exibem identificação visual da marca "Adah" nos cascos e pele de resposta; ficha técnica mantida fielmente conforme dados da Primor Drums (Década de 1980) até substituição ou confirmação das fotos pelo administrador.',
    usageMarks:
      'Conservação muito boa declarada para instrumento vintage da década de 1980.',
    isRareOrVintage: true,
    commercialDescription:
      'Bateria acústica vintage Primor Drums da década de 1980, construída com cascos em mogno nacional e acabamento clássico em celuloide preto. Em configuração tradicional de 5 peças (bumbo 22", toms 12" e 13", surdo 16" e caixa 14" x 5,5"), preserva garras, presilhas, holder e suportes originais de fábrica, canecas redondas, aros de metal e pés de bumbo com saída lateral reta, em conservação muito boa.',
    specsSummary:
      'Marca: Primor Drums · Modelo: Não informado · Período: Década de 1980 · Categoria: Baterias acústicas · Cascos: Mogno nacional · Medidas: Bumbo 22", Caixa 14" x 5,5", Tom 1 12", Tom 2 13", Surdo 16" · Ferragens: Garras/presilhas e holder originais, canecas redondas, pés saída lateral reta, aros de metal · Acabamento: Celuloide Preto · Originalidade: Parcialmente original · Conservação: Muito boa.',
    suggestedStockQty: 1,
    imageAnalyses: [
      {
        index: 0,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Vista frontal ampla enviada na solicitação (imagem principal).',
        recommendedPrimary: true,
      },
      {
        index: 1,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Ângulo frontal direito com caixa e tambores.',
        recommendedPrimary: false,
      },
      {
        index: 2,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Ângulo frontal esquerdo com bumbo e surdo.',
        recommendedPrimary: false,
      },
      {
        index: 3,
        componentTag: 'Caixa',
        visualNotes: 'Detalhe lateral direito com caixa metálica.',
        recommendedPrimary: false,
      },
      {
        index: 4,
        componentTag: 'Tons / Surdos',
        visualNotes: 'Vista superior dos tambores montados e ferragens.',
        recommendedPrimary: false,
      },
      {
        index: 5,
        componentTag: 'Bumbo',
        visualNotes: 'Plano frontal do bumbo e garras/presilhas.',
        recommendedPrimary: false,
      },
    ],
    missingFields: [
      {
        field: 'Modelo',
        reason: 'Informado explicitamente como "Não informado" pelo administrador.',
      },
      {
        field: 'Profundidade de bumbo, tons e surdo',
        reason: 'Apenas os diâmetros (22", 12", 13" e 16") foram informados; mantidos sem estimativa.',
      },
      {
        field: 'Preço de venda (R$)',
        reason: 'Valor editável em aberto ("Valor sob consulta") até definição administrativa.',
      },
    ],
    divergences: [
      {
        field: 'Identificação visual nas fotografias',
        sheetValue: 'Primor Drums (Década de 1980, Celuloide Preto)',
        visualObservation:
          'As 6 fotografias enviadas mostram badges e pele frontal com marca "Adah" e acabamento escurecido amadeirado.',
        severity: 'alta',
        note: 'Ficha técnica da Primor Drums preservada integralmente; recomenda-se conferir se as fotos anexadas pertencem a este lote ou devem ser atualizadas no painel administrativo.',
      },
    ],
    fieldProvenance: {
      name: {
        source: 'ficha_tecnica',
        note: 'Nome estruturado sem inventar modelo, conforme ficha técnica.',
      },
      brandName: {
        source: 'ficha_tecnica',
        note: 'Marca Primor Drums informada pelo administrador.',
      },
      model: {
        source: 'nao_informado',
        note: 'Modelo explicitamente não informado.',
      },
      manufacturingPeriod: {
        source: 'ficha_tecnica',
        note: 'Década de 1980 informada na ficha técnica.',
      },
      categoryName: {
        source: 'ficha_tecnica',
        note: 'Baterias acústicas.',
      },
      shellMaterial: {
        source: 'ficha_tecnica',
        note: 'Mogno nacional informado na ficha técnica.',
      },
      componentMeasurements: {
        source: 'ficha_tecnica',
        note: 'Diâmetros 22", 12", 13", 16" e caixa 14" x 5,5" preservados sem completar profundidades ausentes.',
      },
      hardwareAndAccessories: {
        source: 'ficha_tecnica',
        note: 'Ferragens originais, canecas redondas, pés saída lateral reta e aros de metal.',
      },
      finishAndColor: {
        source: 'ficha_tecnica',
        note: 'Celuloide Preto informado pelo administrador.',
      },
      originality: {
        source: 'ficha_tecnica',
        note: 'Parcialmente original.',
      },
      condition: {
        source: 'ficha_tecnica',
        note: 'Instrumento vintage da década de 1980 em conservação muito boa.',
      },
    },
  },
};

export const PENDING_GOPE_VINTAGE_STAGE: StagedSmartCatalogDraft = {
  stagedKey: 'gope-vintage-estilo-ludwig-1970s',
  suggestedProductId: 'prod-gope-vintage-estilo-ludwig',
  suggestedBrandId: 'brand-gope',
  suggestedCategoryId: 'cat-bateria-acustica-vintage',
  technicalSheet: `IDENTIFICAÇÃO
- Marca: Gope
- Modelo: Bateria Gope customizada para o estilo Ludwig
- Período: Década de 1970
- Categoria: Bateria acústica vintage
- Subcategoria: Bateria Acústica Vintage 4 Peças

CONSTRUÇÃO
- Madeira original com revestimento Grannistone original da época

CONFIGURAÇÃO E MEDIDAS
- Bumbo: 22" x 14"
- Caixa: 14" x 6,5"
- Tom: 13" x 7"
- Surdo: 16" x 16"

FERRAGENS E COMPONENTES
- Garras e presilhas: Modelo vintage
- Holder e suportes: Modelo vintage
- Canecas: Redondas
- Pés do bumbo: Articulação lateral estilo Ludwig
- Aros: Metal

ACABAMENTO
- Tipo: Celuloide
- Cor: Vermelho

ORIGINALIDADE E CONSERVAÇÃO
- Originalidade: Parcialmente original
- Conservação: Muito boa`,
  photos: [
    {
      url: '/assets/aistudio/Screenshot_20261203-191036_0193b69c.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Imagem principal (foto 1 de 10): vista frontal 3/4 completa da Bateria Gope vintage em celuloide vermelho no showroom JM Drums ABC, exibindo bumbo 22"x14" com pele de resposta customizada no estilo Ludwig, tom 13"x7", surdo 16"x16" e caixa metálica 14"x6,5".',
      isPrimary: true,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-191043_8fb04987.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Foto 2 de 10: ângulo frontal direito destacando o bumbo 22"x14", suporte vintage do tom, surdo 16"x16" e pés do bumbo com articulação lateral estilo Ludwig.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-191056_3ca5bcf8.png',
      componentTag: 'Caixa',
      visualNotes:
        'Foto 8 de 10: detalhe fechado da caixa 14"x6,5" com casco metálico cromado, badge original quadrado "Gope · Latin Percussion For The World · Brazilian", canecas vintage, aros de metal e automático.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-191044_4b8a15fd.png',
      componentTag: 'Pele / Casco interno',
      visualNotes:
        'Foto 3 de 10: plano aproximado do tom 13"x7" evidenciando o revestimento interno Grannistone original da época, canecas vintage, holder modelo vintage e aros metálicos.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-191058_78beab60.png',
      componentTag: 'Ferragens / Canoas / Aros',
      visualNotes:
        'Foto 9 de 10: aproximação das ferragens vintage, garras e presilhas do bumbo, holder em L modelo vintage e textura rajada do acabamento em celuloide vermelho.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-191046_3caa8512.png',
      componentTag: 'Tons / Surdos',
      visualNotes:
        'Foto 4 de 10: vista superior do tom 13"x7" e surdo 16"x16" com visualização interna do acabamento Grannistone da época e caixa com placa JM DRUMS ABC.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-191049_c45446ad.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Foto 5 de 10: vista panorâmica elevada exibindo a ergonomia das 4 peças, garras vintage e pés do bumbo articulados.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-191053_4cf3a674.png',
      componentTag: 'Bumbo',
      visualNotes:
        'Foto 6 de 10: vista lateral direita enfatizando a profundidade clássica 22"x14" do bumbo, surdo 16"x16" e garras/presilhas vintage.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-191054_28034332.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Foto 7 de 10: vista superior frontal destacando o tom 13"x7", holder central no bumbo e posicionamento do conjunto no showroom.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
  ],
  analysis: {
    name: 'Gope Vintage — Bateria Customizada Estilo Ludwig (Celuloide Vermelho)',
    brandName: 'Gope',
    model: 'Bateria Gope customizada para o estilo Ludwig',
    manufacturingPeriod: 'Década de 1970',
    yearKnown: false,
    categoryName: 'Bateria acústica vintage',
    subcategory: 'Bateria Acústica Vintage 4 Peças',
    condition: 'Vintage',
    partZone: 'bumbo',
    shellMaterial: 'Madeira original com revestimento Grannistone original da época',
    componentMeasurements: [
      {
        component: 'Bumbo',
        diameter: '22"',
        depth: '14"',
        notes: 'Pés com articulação lateral estilo Ludwig, garras e presilhas modelo vintage',
      },
      {
        component: 'Caixa',
        diameter: '14"',
        depth: '6,5"',
        notes: 'Casco metálico cromado com badge original Gope Brazilian e aros de metal',
      },
      {
        component: 'Tom',
        diameter: '13"',
        depth: '7"',
        notes: 'Holder e suportes modelo vintage, revestimento interno Grannistone',
      },
      {
        component: 'Surdo',
        diameter: '16"',
        depth: '16"',
        notes: 'Surdo de chão com canecas redondas/vintage e aros de metal',
      },
    ],
    hardwareAndAccessories:
      'Garras e presilhas: Modelo vintage · Holder e suportes: Modelo vintage · Canecas: Redondas · Pés do bumbo: Articulação lateral estilo Ludwig · Aros: Metal.',
    finishAndColor: 'Celuloide',
    color: 'Vermelho',
    conservationState: 'Muito boa',
    originality:
      'Parcialmente original (cascos em madeira e revestimento Grannistone originais da década de 1970; customização estética para o estilo Ludwig).',
    importantNotes:
      'Instrumento de fabricação Gope (década de 1970) customizado esteticamente no estilo Ludwig — não se trata de fabricação Ludwig U.S.A.',
    usageMarks:
      'Conservação muito boa para a idade. Celuloide vermelho íntegro com brilho e marcas naturais de uso compatíveis com instrumento vintage da década de 1970.',
    isRareOrVintage: true,
    commercialDescription:
      'Bateria acústica vintage Gope da década de 1970, construída em madeira original com revestimento interno Grannistone original da época e acabamento externo em celuloide vermelho de forte personalidade visual. Em configuração clássica de 4 peças (bumbo 22" x 14", tom 13" x 7", surdo 16" x 16" e caixa 14" x 6,5"), recebeu customização estética inspirada no estilo Ludwig, mantendo a autenticidade estrutural e a sonoridade característica da fabricação Gope.',
    specsSummary:
      'Marca: Gope · Modelo: Bateria Gope customizada para o estilo Ludwig · Período: Década de 1970 · Categoria: Bateria acústica vintage · Construção: Madeira original com revestimento Grannistone original da época · Medidas: Bumbo 22" x 14", Caixa 14" x 6,5", Tom 13" x 7", Surdo 16" x 16" · Ferragens: Garras/presilhas e holder modelo vintage, canecas redondas, pés com articulação lateral estilo Ludwig, aros de metal · Acabamento: Celuloide Vermelho · Originalidade: Parcialmente original · Conservação: Muito boa.',
    suggestedStockQty: 1,
    imageAnalyses: [
      {
        index: 0,
        componentTag: 'Vista geral do kit',
        visualNotes:
          'Vista frontal 3/4 completa destacando celuloide vermelho, bumbo 22"x14", tom, surdo e caixa Gope (imagem principal).',
        recommendedPrimary: true,
      },
      {
        index: 1,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Vista frontal direita com foco no bumbo, suporte do tom e surdo 16"x16".',
        recommendedPrimary: false,
      },
      {
        index: 2,
        componentTag: 'Caixa',
        visualNotes: 'Detalhe fechado da caixa metálica 14"x6,5" com badge Gope Brazilian.',
        recommendedPrimary: false,
      },
      {
        index: 3,
        componentTag: 'Pele / Casco interno',
        visualNotes: 'Detalhe do tom 13"x7" mostrando revestimento interno Grannistone de época.',
        recommendedPrimary: false,
      },
      {
        index: 4,
        componentTag: 'Ferragens / Canoas / Aros',
        visualNotes: 'Aproximação do holder vintage, canecas e pés laterais do bumbo.',
        recommendedPrimary: false,
      },
      {
        index: 5,
        componentTag: 'Tons / Surdos',
        visualNotes: 'Vista superior interna do tom 13"x7" e surdo 16"x16".',
        recommendedPrimary: false,
      },
      {
        index: 6,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Vista panorâmica elevada do conjunto completo.',
        recommendedPrimary: false,
      },
      {
        index: 7,
        componentTag: 'Bumbo',
        visualNotes: 'Ângulo lateral direito mostrando profundidade 22"x14" do bumbo.',
        recommendedPrimary: false,
      },
      {
        index: 8,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Vista superior frontal do kit montado no showroom.',
        recommendedPrimary: false,
      },
    ],
    missingFields: [
      {
        field: 'Preço de venda (R$)',
        reason:
          'Valor não informado pelo administrador; exibido como "Valor sob consulta" até preenchimento no painel administrativo.',
      },
    ],
    divergences: [],
    fieldProvenance: {
      name: {
        source: 'cruzado',
        note: 'Gope Vintage customizada no estilo Ludwig confirmada na ficha e nas fotos.',
      },
      brandName: {
        source: 'cruzado',
        note: 'Fabricação Gope informada na ficha e confirmada no badge original "GOPE BRAZILIAN" da caixa.',
      },
      model: {
        source: 'cruzado',
        note: 'Bateria Gope customizada para o estilo Ludwig (badges e pele de resposta).',
      },
      manufacturingPeriod: {
        source: 'ficha_tecnica',
        note: 'Informado pelo administrador: Década de 1970.',
      },
      categoryName: {
        source: 'ficha_tecnica',
        note: 'Bateria acústica vintage.',
      },
      shellMaterial: {
        source: 'cruzado',
        note: 'Madeira original com revestimento interno branco Grannistone visível nas fotos do tom e surdo.',
      },
      componentMeasurements: {
        source: 'ficha_tecnica',
        note: 'Medidas 22"x14", 14"x6,5", 13"x7" e 16"x16" informadas pelo administrador.',
      },
      hardwareAndAccessories: {
        source: 'cruzado',
        note: 'Garras, holder vintage, aros metálicos e pés laterais confirmados nas fotos.',
      },
      finishAndColor: {
        source: 'cruzado',
        note: 'Acabamento em celuloide vermelho confirmado nas fotografias.',
      },
      originality: {
        source: 'ficha_tecnica',
        note: 'Parcialmente original conforme informado pelo administrador.',
      },
      condition: {
        source: 'cruzado',
        note: 'Instrumento vintage em conservação muito boa.',
      },
      commercialDescription: {
        source: 'cruzado',
        note: 'Descrição curta preservando a autoria Gope e destacando o estilo Ludwig sem confusão de fabricação.',
      },
    },
  },
};

export const PENDING_PEARL_VISION_STAGE: StagedSmartCatalogDraft = {
  stagedKey: 'pearl-vision-azul-birch-2000s',
  suggestedProductId: 'prod-pearl-vision-azul-birch',
  suggestedBrandId: 'brand-pearl',
  suggestedCategoryId: 'cat-baterias-acusticas',
  technicalSheet: `IDENTIFICAÇÃO
- Marca: Pearl
- Modelo: Vision
- Período: Década de 2000
- Categoria: Baterias acústicas
- Subcategoria: Bateria Acústica 6 Peças
- Construção dos cascos: Birch (Bétula)
- Acabamento: Laqueado · Cor: Azul
- Originalidade: Bateria original, com exceção da caixa
- Conservação: Excelente

CONFIGURAÇÃO E MEDIDAS
- Bumbo: 22" x 18"
- Caixa: 14" x 5,5" (Pearl modelo EX incluída — não é a caixa original do conjunto Vision)
- Tom 1: 12" x 7"
- Tom 2: 13" x 8"
- Surdo 1: 14" x 14"
- Surdo 2: 16" x 16"

FERRAGENS E COMPONENTES
- Garras e presilhas originais de fábrica
- Holder e suportes originais Pearl
- Canecas originais de fábrica na cor preta
- Pés do bumbo retráteis
- Aros de metal Power Hoop Black

OBSERVAÇÕES IMPORTANTES
- A caixa que acompanha a bateria não é a original do conjunto.
- Caixa incluída: Pearl modelo EX, medida 14" x 5,5".`,
  photos: [
    {
      url: '/assets/aistudio/Screenshot_20261203-183654_e06ad2de.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Imagem principal: vista frontal ampla da Pearl Vision azul laqueado no showroom JM Drums ABC, exibindo bumbo 22"x18" com pés retráteis e pele de resposta Pearl, dois tons montados no holder original Pearl e os dois surdos de chão (14" e 16").',
      isPrimary: true,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261203-183656_652d69eb.png',
      componentTag: 'Tons / Surdos',
      visualNotes:
        'Vista superior em ângulo destacando os tons 12"x7" e 13"x8" com peles Evans, sistema de fixação original Pearl, canecas pretas, aros Power Hoop Black, surdos ao fundo e borda da caixa incluída (Pearl EX 14"x5,5") à direita.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
  ],
  analysis: {
    name: 'Pearl Vision — Bateria Acústica 6 Peças Azul Laqueado (Birch)',
    brandName: 'Pearl',
    model: 'Vision',
    manufacturingPeriod: 'Década de 2000',
    yearKnown: false,
    categoryName: 'Baterias acústicas',
    subcategory: 'Bateria Acústica 6 Peças',
    condition: 'Seminovo',
    partZone: 'bumbo',
    shellMaterial: 'Birch (Bétula)',
    componentMeasurements: [
      {
        component: 'Bumbo',
        diameter: '22"',
        depth: '18"',
        notes: 'Pés retráteis, garras e presilhas originais de fábrica',
      },
      {
        component: 'Caixa (Pearl EX incluída)',
        diameter: '14"',
        depth: '5,5"',
        notes: 'Pearl modelo EX — não é a caixa original do conjunto Vision',
      },
      {
        component: 'Tom 1',
        diameter: '12"',
        depth: '7"',
        notes: 'Holder e suportes originais Pearl, aros Power Hoop Black',
      },
      {
        component: 'Tom 2',
        diameter: '13"',
        depth: '8"',
        notes: 'Holder e suportes originais Pearl, aros Power Hoop Black',
      },
      {
        component: 'Surdo 1',
        diameter: '14"',
        depth: '14"',
        notes: 'Surdo de chão com pés originais e canecas pretas',
      },
      {
        component: 'Surdo 2',
        diameter: '16"',
        depth: '16"',
        notes: 'Surdo de chão com pés originais e canecas pretas',
      },
    ],
    hardwareAndAccessories:
      'Garras e presilhas originais de fábrica · Holder e suportes originais Pearl · Canecas originais de fábrica na cor preta · Pés do bumbo retráteis · Aros de metal Power Hoop Black.',
    finishAndColor: 'Laqueado Azul',
    color: 'Azul',
    conservationState: 'Excelente',
    originality:
      'Bateria original, com exceção da caixa. Caixa incluída: Pearl modelo EX, medida 14" x 5,5" (não é a componente original do conjunto Vision).',
    importantNotes:
      'A caixa que acompanha a bateria não é a original do conjunto. Caixa incluída: Pearl modelo EX, medida 14" x 5,5".',
    usageMarks:
      'Excelente estado de conservação. Cascos laqueados em azul e ferragens pretas íntegros nas fotografias; peles batedeiras Evans instaladas nos tons e surdos.',
    isRareOrVintage: false,
    commercialDescription:
      'Bateria acústica Pearl Vision da década de 2000 em configuração completa de 6 peças: bumbo 22" x 18", dois tons (12" x 7" e 13" x 8"), dois surdos de chão (14" x 14" e 16" x 16") e caixa 14" x 5,5". Construída com cascos em Birch (Bétula) e acabamento laqueado azul em excelente estado de conservação, entrega projeção definida, ataque articulado e presença equilibrada de graves. Conjunto original de fábrica com garras e presilhas originais, holder e suportes Pearl, canecas originais na cor preta, pés retráteis no bumbo e aros de metal Power Hoop Black. Transparência técnica: a caixa incluída é uma Pearl modelo EX (14" x 5,5"), não sendo a caixa original do conjunto Vision.',
    specsSummary:
      'Marca: Pearl · Modelo: Vision · Período: Década de 2000 · Cascos: Birch (Bétula) · Acabamento: Laqueado Azul · Medidas: Bumbo 22"x18", Caixa 14"x5,5" (Pearl EX), Tom 1 12"x7", Tom 2 13"x8", Surdo 1 14"x14", Surdo 2 16"x16" · Ferragens: Garras/presilhas originais, holder e suportes Pearl, canecas pretas originais, pés retráteis, aros Power Hoop Black · Originalidade: Bateria original, exceto caixa (Pearl EX 14"x5,5" incluída) · Conservação: Excelente.',
    suggestedStockQty: 1,
    imageAnalyses: [
      {
        index: 0,
        componentTag: 'Vista geral do kit',
        visualNotes:
          'Vista frontal 3/4 completa destacando bumbo, tons, dois surdos e acabamento laqueado azul (imagem principal).',
        recommendedPrimary: true,
      },
      {
        index: 1,
        componentTag: 'Tons / Surdos',
        visualNotes:
          'Vista superior detalhando tons montados no holder Pearl, canecas pretas, aros Power Hoop Black e borda da caixa à direita.',
        recommendedPrimary: false,
      },
    ],
    missingFields: [
      {
        field: 'Preço de venda (R$)',
        reason:
          'Valor não informado pelo administrador; exibido como "Valor sob consulta" até preenchimento no painel administrativo.',
      },
      {
        field: 'Preço promocional / Condições de pagamento',
        reason: 'Campos opcionais prontos para preenchimento administrativo.',
      },
    ],
    divergences: [
      {
        field: 'Caixa incluída no conjunto',
        sheetValue: 'Pearl EX 14" x 5,5" (não original do conjunto Vision)',
        visualObservation:
          'Na vista superior (foto 2), observa-se a borda direita de uma caixa com aro cromado, distinta dos aros pretos Power Hoop Black do restante do kit.',
        severity: 'media',
        note: 'Transparência preservada na ficha técnica: caixa incluída é uma Pearl modelo EX 14" x 5,5", não pertencente originalmente à série Vision.',
      },
    ],
    fieldProvenance: {
      name: {
        source: 'cruzado',
        note: 'Pearl Vision identificada nos badges dos cascos e confirmada na ficha técnica.',
      },
      brandName: {
        source: 'cruzado',
        note: 'Pearl informada na ficha e visível na pele frontal e ferragens.',
      },
      model: {
        source: 'cruzado',
        note: 'Badge "Pearl VISION" visível nos cascos de tom e surdo.',
      },
      manufacturingPeriod: {
        source: 'ficha_tecnica',
        note: 'Informado na ficha técnica: Década de 2000.',
      },
      categoryName: {
        source: 'ficha_tecnica',
        note: 'Categoria: Baterias acústicas.',
      },
      subcategory: {
        source: 'cruzado',
        note: 'Configuração 6 peças confirmada pelas medidas e imagens.',
      },
      shellMaterial: {
        source: 'ficha_tecnica',
        note: 'Birch (Bétula) informado na ficha técnica.',
      },
      componentMeasurements: {
        source: 'ficha_tecnica',
        note: 'Medidas 22x18, 14x5,5, 12x7, 13x8, 14x14 e 16x16 informadas pelo administrador.',
      },
      hardwareAndAccessories: {
        source: 'cruzado',
        note: 'Canecas pretas, holder Pearl, pés retráteis e aros Power Hoop Black confirmados visualmente e na ficha.',
      },
      finishAndColor: {
        source: 'cruzado',
        note: 'Acabamento laqueado azul confirmado visualmente nos cascos.',
      },
      originality: {
        source: 'ficha_tecnica',
        note: 'Declarada original de fábrica com exceção explícita da caixa Pearl modelo EX 14" x 5,5".',
      },
      condition: {
        source: 'cruzado',
        note: 'Excelente estado de conservação confirmado na ficha e nas fotos.',
      },
      usageMarks: {
        source: 'cruzado',
        note: 'Conservação excelente e peles Evans observadas nos tons/surdos.',
      },
      commercialDescription: {
        source: 'cruzado',
        note: 'Redigida com base exclusiva nas especificações técnicas documentadas e fotografias reais.',
      },
    },
  },
};

export const PENDING_ODERY_INROCK_STAGE: StagedSmartCatalogDraft = {
  stagedKey: 'odery-inrock-branco-2020s',
  suggestedProductId: 'prod-odery-inrock-branco',
  suggestedBrandId: 'brand-odery',
  suggestedCategoryId: 'cat-baterias-acusticas',
  technicalSheet: `IDENTIFICAÇÃO
- Marca: Odery
- Período: Década de 2020
- Categoria: Baterias acústicas
- Construção dos cascos: Basswood
- Acabamento: Revestimento especial branco
- Originalidade: Totalmente original
- Conservação: Excelente

CONFIGURAÇÃO E MEDIDAS
- Bumbo: 20" x 17"
- Caixa: 14" x 6"
- Tom 1: 10" x 7"
- Tom 2: 12" x 8"
- Surdo: 14" x 13"

FERRAGENS E COMPONENTES
- Garras e presilhas: Originais de fábrica
- Holder e suportes: Originais da marca
- Canecas: Redondas
- Pés do bumbo: Retráteis
- Aros: Metal`,
  photos: [
    {
      url: '/assets/aistudio/Screenshot_20261130-212209_709cbaf7.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Imagem principal (foto 4 de 5): vista frontal ampla da bateria completa montada no estúdio com bumbo Odery inRock, dois tons, surdo, caixa, máquina de chimbal e estante girafa.',
      isPrimary: true,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261130-212202_8e2bcbcf.png',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Foto 1 de 5: ângulo frontal 3/4 destacando a caixa na estante, pés retráteis do bumbo e pele de resposta preta Odery inRock com furo.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261130-212207_633cf3c8.png',
      componentTag: 'Pele / Casco interno',
      visualNotes:
        'Foto 3 de 5: vista superior dos tambores mostrando as peles batedeiras com marca RMV nos tons e surdo, tom holder duplo e badges inRock.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261130-212205_17216844.png',
      componentTag: 'Tons / Surdos',
      visualNotes:
        'Foto 2 de 5: vista lateral direita destacando bumbo, tons montados no holder duplo, surdo de chão e estante girafa.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
    {
      url: '/assets/aistudio/Screenshot_20261130-212211_9b56d52f.png',
      componentTag: 'Badge / Número de série',
      visualNotes:
        'Foto 5 de 5: plano fechado nos cascos com revestimento rajado branco, badge "inRock series", garras/presilhas do bumbo e formato angular das canecas.',
      isPrimary: false,
      resolutionLabel: '1080×2400px (Original)',
    },
  ],
  analysis: {
    name: 'Bateria Acústica Odery inRock 5 Peças — Revestimento Especial Branco',
    brandName: 'Odery',
    model: 'inRock Series',
    manufacturingPeriod: 'Década de 2020',
    yearKnown: false,
    categoryName: 'Baterias acústicas',
    subcategory: 'Bateria Acústica 5 Peças',
    condition: 'Seminovo',
    partZone: 'bumbo',
    shellMaterial: 'Basswood',
    componentMeasurements: [
      {
        component: 'Bumbo',
        diameter: '20"',
        depth: '17"',
        notes: 'Pés retráteis e pele de resposta Odery inRock preta com furo',
      },
      {
        component: 'Caixa',
        diameter: '14"',
        depth: '6"',
        notes: 'Mesmo revestimento especial branco rajado do kit',
      },
      {
        component: 'Tom 1',
        diameter: '10"',
        depth: '7"',
        notes: 'Montado em holder duplo original sobre o bumbo',
      },
      {
        component: 'Tom 2',
        diameter: '12"',
        depth: '8"',
        notes: 'Montado em holder duplo original sobre o bumbo',
      },
      {
        component: 'Surdo',
        diameter: '14"',
        depth: '13"',
        notes: 'Surdo de chão com pés',
      },
    ],
    hardwareAndAccessories:
      'Garras e presilhas: Originais de fábrica · Holder e suportes: Originais da marca · Canecas: Redondas (observação de divergência visual: nas fotografias em detalhe, as canecas nos cascos apresentam formato angular/trapezoidal, pendente de confirmação física) · Pés do bumbo: Retráteis · Aros: Metal (cromados nos tambores e acabamento preto no bumbo visível nas fotos).',
    finishAndColor: 'Revestimento especial branco',
    color: 'Branco',
    conservationState: 'Excelente',
    originality: 'Totalmente original',
    usageMarks:
      'Conservação: Excelente. Sem oxidações ou danos aparentes nas fotografias; peles batedeiras RMV montadas.',
    isRareOrVintage: false,
    commercialDescription:
      'Bateria acústica Odery linha inRock em configuração 5 peças (Bumbo 20"x17", Caixa 14"x6", Tom 1 10"x7", Tom 2 12"x8" e Surdo 14"x13"), com cascos em Basswood e acabamento em revestimento especial branco. Instrumento da década de 2020, totalmente original e em excelente estado de conservação, com garras, presilhas, holder e suportes originais da marca, pés do bumbo retráteis e aros de metal.',
    specsSummary:
      'Marca: Odery · Linha: inRock · Período: Década de 2020 · Cascos: Basswood · Bumbo 20"x17", Caixa 14"x6", Tom 1 10"x7", Tom 2 12"x8", Surdo 14"x13" · Garras e presilhas originais de fábrica · Holder e suportes originais da marca · Canecas: Redondas (divergência visual pendente de confirmação) · Pés do bumbo: Retráteis · Aros: Metal · Acabamento: Revestimento especial branco · Originalidade: Totalmente original · Conservação: Excelente.',
    suggestedStockQty: 1,
    imageAnalyses: [
      {
        index: 0,
        componentTag: 'Vista geral do kit',
        visualNotes:
          'Melhor vista frontal completa do kit montado (foto 4 de 5), recomendada como imagem principal.',
        recommendedPrimary: true,
      },
      {
        index: 1,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Vista frontal 3/4 com caixa, bumbo e máquina de chimbal.',
        recommendedPrimary: false,
      },
      {
        index: 2,
        componentTag: 'Pele / Casco interno',
        visualNotes: 'Vista superior exibindo peles RMV nos tons/surdo e badges inRock.',
        recommendedPrimary: false,
      },
      {
        index: 3,
        componentTag: 'Tons / Surdos',
        visualNotes: 'Vista lateral direita com bumbo, tons, surdo e estante girafa.',
        recommendedPrimary: false,
      },
      {
        index: 4,
        componentTag: 'Badge / Número de série',
        visualNotes:
          'Detalhe fechado dos cascos, badge inRock series, garras do bumbo e formato das canecas.',
        recommendedPrimary: false,
      },
    ],
    missingFields: [
      {
        field: 'Ano exato de fabricação',
        reason: 'Informada apenas a década ("Década de 2020").',
      },
    ],
    divergences: [
      {
        field: 'Canecas (canoas)',
        sheetValue: 'Redondas',
        visualObservation:
          'Nas fotografias em detalhe (foto 5 de 5 e foto 3 de 5), as canecas nos cascos apresentam formato angular/trapezoidal com cantos chanfrados (padrão Odery inRock), e não formato redondo.',
        severity: 'alta',
        note: 'Confirmar fisicamente e ajustar o texto para "Canecas angulares/trapezoidais" antes da publicação se necessário.',
      },
      {
        field: 'Aros (bumbo vs tambores)',
        sheetValue: 'Metal',
        visualObservation:
          'Caixa, tons e surdo possuem aros de metal cromado, enquanto o aro do bumbo nas fotos possui acabamento preto (confirmar se metal pintado ou madeira preta).',
        severity: 'media',
        note: 'Sinalizado para conferência administrativa antes da publicação.',
      },
    ],
    fieldProvenance: {
      name: {
        source: 'cruzado',
        note: 'Marca e acabamento da ficha cruzados com modelo inRock Series visível nas fotos.',
      },
      brandName: {
        source: 'cruzado',
        note: 'Odery informada na ficha e visível na pele frontal do bumbo.',
      },
      model: {
        source: 'inferido_foto',
        note: 'Identificado como "inRock series" nos badges dos tambores e pele frontal.',
      },
      manufacturingPeriod: {
        source: 'ficha_tecnica',
        note: 'Informado na ficha técnica: Década de 2020.',
      },
      categoryName: {
        source: 'ficha_tecnica',
        note: 'Informado na ficha técnica: Baterias acústicas.',
      },
      subcategory: {
        source: 'cruzado',
        note: 'Configuração de 5 peças confirmada na ficha e nas fotos.',
      },
      shellMaterial: {
        source: 'ficha_tecnica',
        note: 'Basswood informado na ficha técnica.',
      },
      componentMeasurements: {
        source: 'ficha_tecnica',
        note: 'Todas as medidas (20x17, 14x6, 10x7, 12x8, 14x13) fornecidas pelo administrador.',
      },
      hardwareAndAccessories: {
        source: 'cruzado',
        note: 'Dados da ficha cruzados com ferragens visíveis; divergência sinalizada em canecas.',
      },
      finishAndColor: {
        source: 'cruzado',
        note: 'Revestimento especial branco confirmado pelo padrão rajado branco nas fotos.',
      },
      originality: {
        source: 'ficha_tecnica',
        note: 'Declarada como totalmente original pelo administrador.',
      },
      condition: {
        source: 'cruzado',
        note: 'Conservação excelente informada na ficha; estado visual consistente nas fotos.',
      },
      usageMarks: {
        source: 'cruzado',
        note: 'Conservação excelente declarada; peles batedeiras RMV observadas nas fotos.',
      },
      commercialDescription: {
        source: 'cruzado',
        note: 'Redigida exclusivamente com base nos dados documentados e visíveis.',
      },
    },
  },
  commercialPricing: {
    price: 4490,
    completePrice: 4490,
    showPrice: true,
    commercialStatus: 'Disponível',
    available: true,
    supportsShellPack: true,
    purchaseConfigurations: ['complete', 'shell_pack'],
    maxNoInterestInstallments: 3,
    maxWithInterestInstallments: 10,
    paymentConditions:
      'À vista R$ 4.490,00 · Em até 3x sem juros · Ou em até 10x com acréscimo de juros',
    whatsappCompleteMessage:
      'Olá! Estou acessando o catálogo da JM DRUMS ABC e tenho interesse na bateria Odery inRock 5 peças, revestimento especial branco, anunciada por R$ 4.490,00. Gostaria de consultar a disponibilidade e as condições de pagamento.',
    whatsappShellPackMessage:
      'Olá! Estou acessando o catálogo da JM DRUMS ABC e gostaria de consultar o valor da bateria Odery inRock branca na configuração Shell Pack, somente os tambores, e suas condições de pagamento.',
  },
};

export const MAPEX_VINTAGE_1990_GREEN_LACQUER_STAGE: StagedSmartCatalogDraft = {
  stagedKey: 'mapex-vintage-1990-green-lacquer',
  suggestedProductId: 'mapex-vintage-1990-green-lacquer',
  suggestedBrandId: 'brand-mapex',
  suggestedCategoryId: 'cat-baterias-acusticas',
  technicalSheet: `IDENTIFICAÇÃO
- Título: Mapex Vintage — Anos 90
- Subtítulo: Bateria acústica laqueada verde — Totalmente original
- Marca: Mapex
- Modelo: Não informado
- Período: Década de 1990
- Categoria: Baterias acústicas
- Classificação: Vintage & Raridades
- Construção dos cascos: Basswood

CONFIGURAÇÃO E MEDIDAS (5 PEÇAS)
- Bumbo: 22" de diâmetro
- Caixa: 14" x 5,5"
- Tom 1: 12" de diâmetro
- Tom 2: 13" de diâmetro
- Surdo: 16" de diâmetro

FERRAGENS E COMPONENTES
- Garras e presilhas: Originais de fábrica
- Holder e suportes: Originais da marca
- Canecas: Formato retangular
- Pés do bumbo: Retráteis
- Aros: Metálicos

ACABAMENTO
- Tipo: Laqueado
- Cor predominante: Verde

ORIGINALIDADE E CONSERVAÇÃO
- Originalidade: Totalmente original, conforme ficha técnica fornecida
- Estado de conservação: Muito bom`,
  photos: [
    {
      url: '/assets/aistudio/730891109_998644989193099_15738938648297216_n_0042c751.jpg',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Fotografia principal (vista frontal completa): Mapex laqueada verde montada no showroom JM Drums ABC com bumbo 22" (pele MAPEX), tons 12" e 13" no holder original, surdo 16", caixa 14" x 5,5" e ferragens.',
      isPrimary: true,
      resolutionLabel: '960×720px (Original)',
    },
    {
      url: '/assets/aistudio/730628384_3819980451473227_6921021363756142153_n_2e8fc140.jpg',
      componentTag: 'Vista geral do kit',
      visualNotes:
        'Vista frontal em ângulo esquerdo evidenciando o surdo 16", os dois tons, o bumbo 22" com pele MAPEX, a caixa e o conjunto de ferragens.',
      isPrimary: false,
      resolutionLabel: '960×720px (Original)',
    },
    {
      url: '/assets/aistudio/730688109_1044141904973544_8764181501055749573_n_8a5f62c0.jpg',
      componentTag: 'Caixa',
      visualNotes:
        'Vista lateral direita destacando a caixa 14" x 5,5" laqueada verde, o bumbo 22" com pés retráteis e a máquina de chimbal.',
      isPrimary: false,
      resolutionLabel: '960×720px (Original)',
    },
    {
      url: '/assets/aistudio/730783421_1073232141931740_8804628648907616547_n_70b1b42f.jpg',
      componentTag: 'Tons / Surdos',
      visualNotes:
        'Vista lateral esquerda destacando o surdo 16", tons 12" e 13", garras e presilhas originais e pés retráteis do bumbo.',
      isPrimary: false,
      resolutionLabel: '960×720px (Original)',
    },
    {
      url: '/assets/aistudio/730530076_1384955530211893_1146004367197437944_n_76cdbc16.jpg',
      componentTag: 'Tons / Surdos',
      visualNotes:
        'Vista superior dos 5 tambores montados, mostrando tons 12" e 13", surdo 16", caixa 14" x 5,5", holder duplo e aros metálicos.',
      isPrimary: false,
      resolutionLabel: '960×720px (Original)',
    },
    {
      url: '/assets/aistudio/730628429_1392579499415611_3244888771541367938_n_6f8f06dd.jpg',
      componentTag: 'Badge / Número de série',
      visualNotes:
        'Detalhe aproximado do acabamento laqueado verde sobre madeira, canecas em formato retangular, ferragens cromadas e badge original Mapex no casco.',
      isPrimary: false,
      resolutionLabel: '720×960px (Original)',
    },
  ],
  videos: [
    {
      id: 'video-mapex-vintage-1990-detalhes',
      url: '/assets/aistudio/Product_presentation_video_showcase_ab0d28cb_0c473130.mp4',
      title: 'Conheça esta bateria em detalhes',
      posterUrl: '/assets/aistudio/mapex_vintage_1990_video_poster.jpg',
      mimeType: 'video/mp4',
      sortOrder: 0,
      positionInGallery: 1,
      autoplayWhenVisible: true,
      mutedByDefault: true,
      loop: true,
      notes:
        'Conheça esta bateria em detalhes — apresentação em vídeo da Mapex Vintage Anos 90 laqueada verde no showroom JM Drums ABC.',
    },
  ],
  analysis: {
    name: 'Mapex Vintage — Anos 90',
    brandName: 'Mapex',
    model: 'Não informado',
    manufacturingPeriod: 'Década de 1990',
    yearKnown: false,
    categoryName: 'Baterias acústicas',
    subcategory: 'Bateria acústica laqueada verde — Totalmente original',
    condition: 'Vintage',
    partZone: 'bumbo',
    shellMaterial: 'Basswood',
    componentMeasurements: [
      {
        component: 'Bumbo',
        diameter: '22"',
        depth: '',
        notes: '22" de diâmetro (profundidade não informada) · Pés retráteis',
      },
      {
        component: 'Caixa',
        diameter: '14"',
        depth: '5,5"',
        notes: 'Aros metálicos · Acabamento laqueado verde',
      },
      {
        component: 'Tom 1',
        diameter: '12"',
        depth: '',
        notes: '12" de diâmetro (profundidade não informada)',
      },
      {
        component: 'Tom 2',
        diameter: '13"',
        depth: '',
        notes: '13" de diâmetro (profundidade não informada)',
      },
      {
        component: 'Surdo',
        diameter: '16"',
        depth: '',
        notes: '16" de diâmetro (profundidade não informada)',
      },
    ],
    hardwareAndAccessories:
      'Garras e presilhas: Originais de fábrica · Holder e suportes: Originais da marca · Canecas: Formato retangular · Pés do bumbo: Retráteis · Aros: Metálicos.',
    finishAndColor: 'Laqueado',
    color: 'Verde',
    conservationState: 'Muito bom',
    originality: 'Totalmente original, conforme ficha técnica fornecida.',
    usageMarks:
      'Estado de conservação muito bom para instrumento da década de 1990, mantendo acabamento laqueado verde e componentes originais.',
    isRareOrVintage: true,
    commercialDescription:
      'Mapex da década de 1990, uma bateria que preserva a identidade e as características construtivas da marca nesse período.\n\nConstruída com cascos em Basswood, apresenta acabamento laqueado verde, ferragens originais de fábrica e configuração clássica de cinco tambores.\n\nSeu estado de conservação e sua originalidade tornam este instrumento uma excelente opção para bateristas, apreciadores de instrumentos vintage e colecionadores.\n\nUma oportunidade de conhecer e adquirir um instrumento que carrega a personalidade de uma importante época da história da bateria acústica.\n\nJM DRUMS ABC — Instrumentos com história, qualidade e personalidade.',
    specsSummary:
      'Marca: Mapex · Modelo: Não informado · Período: Década de 1990 (Anos 90) · Classificação: Vintage & Raridades · Categoria: Baterias acústicas · Cascos: Basswood · Quantidade de tambores: 5 peças (Bumbo 22", Caixa 14" x 5,5", Tom 1 12", Tom 2 13", Surdo 16") · Ferragens: Garras e presilhas originais de fábrica, holder e suportes originais da marca, canecas formato retangular, pés do bumbo retráteis, aros metálicos · Acabamento: Laqueado Verde (Green Lacquer) · Originalidade: Totalmente original · Estado de conservação: Muito bom · Palavras-chave: Mapex, Vintage, Anos 90, Basswood, Green Lacquer, Bateria Acústica, Original, Colecionadores, JM Drums ABC.',
    suggestedStockQty: 1,
    imageAnalyses: [
      {
        index: 0,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Fotografia principal (vista frontal completa do kit montado no showroom).',
        recommendedPrimary: true,
      },
      {
        index: 1,
        componentTag: 'Vista geral do kit',
        visualNotes: 'Vista frontal em ângulo esquerdo com visão ampla de todos os tambores.',
        recommendedPrimary: false,
      },
      {
        index: 2,
        componentTag: 'Caixa',
        visualNotes: 'Vista lateral direita destacando a caixa 14" x 5,5" e o bumbo 22".',
        recommendedPrimary: false,
      },
      {
        index: 3,
        componentTag: 'Tons / Surdos',
        visualNotes: 'Vista lateral esquerda destacando surdo 16", tons e garras do bumbo.',
        recommendedPrimary: false,
      },
      {
        index: 4,
        componentTag: 'Tons / Surdos',
        visualNotes: 'Vista superior dos 5 tambores, aros metálicos e holder duplo.',
        recommendedPrimary: false,
      },
      {
        index: 5,
        componentTag: 'Badge / Número de série',
        visualNotes: 'Detalhe do acabamento laqueado verde, canecas retangulares e badge Mapex.',
        recommendedPrimary: false,
      },
    ],
    missingFields: [
      {
        field: 'Modelo',
        reason: 'Informado como "Não informado" na ficha técnica oficial.',
      },
      {
        field: 'Profundidade de bumbo, tons e surdo',
        reason: 'Informados apenas os diâmetros (22", 12", 13" e 16"), preservados sem estimativa.',
      },
      {
        field: 'Preço',
        reason: 'Sob consulta — disponibilidade mediante consulta à JM DRUMS ABC.',
      },
    ],
    divergences: [],
    fieldProvenance: {
      name: {
        source: 'ficha_tecnica',
        note: 'Título oficial definido: Mapex Vintage — Anos 90.',
      },
      brandName: {
        source: 'cruzado',
        note: 'Marca Mapex confirmada na ficha técnica, pele frontal do bumbo e badge no casco.',
      },
      model: {
        source: 'nao_informado',
        note: 'Modelo mantido como Não informado conforme ficha técnica.',
      },
      manufacturingPeriod: {
        source: 'ficha_tecnica',
        note: 'Período: Década de 1990.',
      },
      categoryName: {
        source: 'ficha_tecnica',
        note: 'Categoria Baterias acústicas · Classificação Vintage & Raridades.',
      },
      shellMaterial: {
        source: 'ficha_tecnica',
        note: 'Construção dos cascos em Basswood.',
      },
      componentMeasurements: {
        source: 'ficha_tecnica',
        note: 'Bumbo 22", Caixa 14" x 5,5", Tom 1 12", Tom 2 13", Surdo 16" (5 peças).',
      },
      hardwareAndAccessories: {
        source: 'cruzado',
        note: 'Garras/presilhas e holder/suportes originais, canecas retangulares, pés retráteis e aros metálicos confirmados nas fotos.',
      },
      finishAndColor: {
        source: 'cruzado',
        note: 'Acabamento laqueado verde confirmado em todas as 6 fotografias reais.',
      },
      originality: {
        source: 'ficha_tecnica',
        note: 'Totalmente original, conforme ficha técnica fornecida.',
      },
      condition: {
        source: 'cruzado',
        note: 'Instrumento vintage em estado de conservação muito bom.',
      },
      usageMarks: {
        source: 'cruzado',
        note: 'Conservação muito bom verificada nas fotografias reais.',
      },
      commercialDescription: {
        source: 'ficha_tecnica',
        note: 'Descrição comercial oficial da JM DRUMS ABC.',
      },
    },
  },
};

export const STAGED_CATALOG_PRODUCTS: StagedSmartCatalogDraft[] = [
  PENDING_LUDWIG_METALLIC_GREEN_STAGE,
  PENDING_GOPE_VINTAGE_1970_STAGE,
  PENDING_MAPEX_VINTAGE_STAGE,
  PENDING_PRIMOR_DRUMS_STAGE,
  PENDING_GOPE_VINTAGE_STAGE,
  PENDING_PEARL_VISION_STAGE,
  PENDING_ODERY_INROCK_STAGE,
  MAPEX_VINTAGE_1990_GREEN_LACQUER_STAGE,
];

export function stagedDraftToCatalogProduct(stage: StagedSmartCatalogDraft): Product {
  const orderedPhotos = [...stage.photos].sort((a, b) =>
    a.isPrimary === b.isPrimary ? 0 : a.isPrimary ? -1 : 1,
  );
  const pricing = stage.commercialPricing;
  const hasExplicitPrice = typeof pricing?.price === 'number' && pricing.price > 0;
  const resolvedPrice = hasExplicitPrice ? pricing.price : DEFAULT_PRODUCT_PRICE_BRL;
  const resolvedPriceCents = hasExplicitPrice
    ? reaisToCents(pricing.price)
    : DEFAULT_PRODUCT_PRICE_CENTS;
  const resolvedCompletePrice =
    typeof pricing?.completePrice === 'number' && pricing.completePrice > 0
      ? pricing.completePrice
      : resolvedPrice;
  const resolvedCompleteCents = reaisToCents(resolvedCompletePrice);
  const resolvedShellPackCents =
    typeof pricing?.shellPackPrice === 'number' && pricing.shellPackPrice > 0
      ? reaisToCents(pricing.shellPackPrice)
      : undefined;

  const supportsShellPack =
    pricing?.supportsShellPack ??
    isProductShellPackCompatible({
      categoryName: stage.analysis.categoryName,
      subcategory: stage.analysis.subcategory,
      name: stage.analysis.name,
      supportsShellPack: undefined,
      purchaseConfigurations: pricing?.purchaseConfigurations,
    });
  const purchaseConfigurations: PurchaseConfigurationType[] =
    pricing?.purchaseConfigurations ??
    (supportsShellPack ? ['complete', 'shell_pack'] : ['complete']);

  return {
    id: stage.suggestedProductId,
    name: stage.analysis.name,
    brandId: stage.suggestedBrandId,
    brandName: stage.analysis.brandName,
    model: stage.analysis.model,
    categoryId: stage.suggestedCategoryId,
    categoryName: stage.analysis.categoryName,
    subcategory: stage.analysis.subcategory,
    condition: stage.analysis.condition,
    manufacturingPeriod: stage.analysis.manufacturingPeriod,
    yearKnown: stage.analysis.yearKnown,
    year: stage.analysis.year,
    shellMaterial: stage.analysis.shellMaterial,
    componentMeasurements: stage.analysis.componentMeasurements,
    hardwareAndAccessories: stage.analysis.hardwareAndAccessories,
    finishAndColor: stage.analysis.finishAndColor,
    color: stage.analysis.color,
    conservationState: stage.analysis.conservationState || 'Excelente',
    originality: stage.analysis.originality,
    importantNotes: stage.analysis.importantNotes,
    usageMarks: stage.analysis.usageMarks,
    isRareOrVintage: stage.analysis.isRareOrVintage,
    partZone: stage.analysis.partZone,
    description: stage.analysis.commercialDescription,
    specs: stage.analysis.specsSummary,
    price: resolvedPrice,
    priceCents: resolvedPriceCents,
    defaultPrice: DEFAULT_PRODUCT_PRICE_BRL,
    defaultPriceCents: DEFAULT_PRODUCT_PRICE_CENTS,
    completePrice: resolvedCompletePrice,
    completePriceCents: resolvedCompleteCents,
    ...(pricing?.shellPackPrice !== undefined
      ? {
          shellPackPrice: pricing.shellPackPrice,
          shellPackPriceCents: resolvedShellPackCents,
        }
      : {}),
    paymentConditions:
      pricing?.paymentConditions ||
      'À vista R$ 3.000,00 · Em até 3x sem juros · Ou em até 10x com acréscimo de juros',
    supportsShellPack,
    purchaseConfigurations,
    maxNoInterestInstallments:
      pricing?.maxNoInterestInstallments ?? DEFAULT_MAX_NO_INTEREST_INSTALLMENTS,
    maxWithInterestInstallments:
      pricing?.maxWithInterestInstallments ?? DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS,
    ...(pricing?.interestRatePercent !== undefined
      ? { interestRatePercent: pricing.interestRatePercent }
      : {}),
    isProvisionalPrice: !hasExplicitPrice,
    commercialUpdatedAt: '2026-12-05T12:12:00Z',
    ...(pricing?.whatsappCompleteMessage
      ? { whatsappCompleteMessage: pricing.whatsappCompleteMessage }
      : {}),
    ...(pricing?.whatsappShellPackMessage
      ? { whatsappShellPackMessage: pricing.whatsappShellPackMessage }
      : {}),
    commercialStatus: pricing?.commercialStatus ?? 'Disponível',
    showPrice: pricing?.showPrice ?? true,
    stockQty: stage.analysis.suggestedStockQty || 1,
    available: pricing?.available ?? true,
    publicationStatus: 'publicado',
    active: true,
    featured: true,
    isDemo: false,
    viewsCount: 0,
    imageUrls: orderedPhotos.map((p) => p.url),
    imageMetadata: orderedPhotos.map((p, idx) => ({
      url: p.url,
      componentTag: p.componentTag,
      visualNotes: p.visualNotes,
      isPrimary: idx === 0,
      sortOrder: idx,
    })),
    ...(stage.videos?.length ? { videos: stage.videos } : {}),
    fieldProvenance: stage.analysis.fieldProvenance,
    createdAt: '2026-12-03T12:00:00Z',
    updatedAt: '2026-12-03T12:00:00Z',
    updatedBy: 'catalog-registry',
  };
}

export const REAL_SHOWROOM_PRODUCTS: Product[] = STAGED_CATALOG_PRODUCTS.map(
  stagedDraftToCatalogProduct,
);
