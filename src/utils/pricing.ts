import { DEFAULT_COMMERCIAL_CONFIG } from '@/src/config/store';
import type { Product, PurchaseConfigurationType } from '@/src/types/domain';

export const DEFAULT_PRODUCT_PRICE_BRL = DEFAULT_COMMERCIAL_CONFIG.defaultPriceBRL;
export const DEFAULT_PRODUCT_PRICE_CENTS = DEFAULT_COMMERCIAL_CONFIG.defaultPriceCents;
export const DEFAULT_MAX_NO_INTEREST_INSTALLMENTS =
  DEFAULT_COMMERCIAL_CONFIG.maxNoInterestInstallments;
export const DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS =
  DEFAULT_COMMERCIAL_CONFIG.maxWithInterestInstallments;

export function reaisToCents(value: number | undefined | null): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value * 100);
}

export function centsToReais(cents: number | undefined | null): number {
  if (typeof cents !== 'number' || !Number.isFinite(cents) || cents <= 0) return 0;
  return Math.round(cents) / 100;
}

export interface NoInterestInstallmentPlan {
  installments: number;
  /** Valor de referência por parcela em reais */
  perInstallment: number;
  /** Valor de referência por parcela em centavos */
  perInstallmentCents: number;
  /** Indica se todas as parcelas têm exatamente o mesmo valor em centavos */
  isExactEqual: boolean;
  /** Lista exata de parcelas em reais garantindo soma idêntica ao valor total */
  exactInstallments: number[];
  /** Soma exata das parcelas em reais (sem divergência de centavos) */
  total: number;
  /** Soma exata das parcelas em centavos */
  totalCents: number;
}

export interface WithInterestInstallmentPlan {
  installments: number;
  perInstallment: number;
  totalWithInterest: number;
  monthlyRatePercent: number;
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })
    .format(value)
    .replace(/\u00a0/g, ' ');
}

/**
 * Calcula um plano de parcelamento sem juros (ex: 1x, 2x, 3x) usando aritmética
 * inteira em centavos para garantir que os arredondamentos não alterem o valor total.
 */
export function calculateNoInterestPlan(
  totalAmount: number,
  installments: number,
  explicitTotalCents?: number,
): NoInterestInstallmentPlan {
  const safeTotalCents =
    typeof explicitTotalCents === 'number' && Number.isFinite(explicitTotalCents) && explicitTotalCents >= 0
      ? Math.round(explicitTotalCents)
      : Math.max(0, Math.round((Number(totalAmount) || 0) * 100));
  const n = Math.max(1, Math.floor(installments));

  const baseCents = Math.floor(safeTotalCents / n);
  const remainderCents = safeTotalCents - baseCents * n;

  // Distribui os centavos residuais nas primeiras parcelas para somar exatamente safeTotalCents
  const exactCents: number[] = [];
  for (let i = 0; i < n; i++) {
    exactCents.push(baseCents + (i < remainderCents ? 1 : 0));
  }

  const displayCents = Math.round(safeTotalCents / n);
  const exactInstallments = exactCents.map((c) => c / 100);
  const sumCents = exactCents.reduce((acc, c) => acc + c, 0);

  return {
    installments: n,
    perInstallment: displayCents / 100,
    perInstallmentCents: displayCents,
    isExactEqual: remainderCents === 0,
    exactInstallments,
    total: sumCents / 100,
    totalCents: sumCents,
  };
}

/**
 * Gera automaticamente a tabela de parcelamento sem juros de 1x até o limite configurado (padrão: 3x).
 */
export function buildNoInterestPlans(
  totalAmount: number,
  maxInstallments: number = DEFAULT_MAX_NO_INTEREST_INSTALLMENTS,
  explicitTotalCents?: number,
): NoInterestInstallmentPlan[] {
  const safeMax = Math.max(1, Math.min(12, Math.floor(maxInstallments)));
  const plans: NoInterestInstallmentPlan[] = [];
  for (let n = 1; n <= safeMax; n++) {
    plans.push(calculateNoInterestPlan(totalAmount, n, explicitTotalCents));
  }
  return plans;
}

/**
 * Calcula planos de 4x até maxWithInterest (padrão 10x) SOMENTE quando existir
 * uma taxa comercial previamente cadastrada (interestRatePercent > 0).
 */
export function buildWithInterestPlans(
  totalAmount: number,
  monthlyInterestRatePercent?: number,
  minInstallments: number = DEFAULT_MAX_NO_INTEREST_INSTALLMENTS + 1,
  maxInstallments: number = DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS,
): WithInterestInstallmentPlan[] {
  if (
    typeof monthlyInterestRatePercent !== 'number' ||
    !Number.isFinite(monthlyInterestRatePercent) ||
    monthlyInterestRatePercent <= 0 ||
    totalAmount <= 0
  ) {
    return [];
  }

  const rate = monthlyInterestRatePercent / 100;
  const start = Math.max(2, Math.floor(minInstallments));
  const end = Math.max(start, Math.floor(maxInstallments));
  const plans: WithInterestInstallmentPlan[] = [];

  for (let n = start; n <= end; n++) {
    // Tabela Price (juros compostos mensais)
    const factor = (rate * Math.pow(1 + rate, n)) / (Math.pow(1 + rate, n) - 1);
    const installmentCents = Math.round(totalAmount * factor * 100);
    const totalWithInterest = (installmentCents * n) / 100;
    plans.push({
      installments: n,
      perInstallment: installmentCents / 100,
      totalWithInterest,
      monthlyRatePercent: monthlyInterestRatePercent,
    });
  }

  return plans;
}

const DRUM_KIT_CATEGORY_TOKENS = [
  'baterias acusticas',
  'bateria acustica',
  'bateria acustica vintage',
  'baterias completas',
  'baterias novas',
  'baterias usadas',
  'baterias vintage',
];

const NON_DRUM_KIT_CATEGORY_TOKENS = [
  'caixas',
  'caixa',
  'pratos',
  'prato',
  'peles',
  'pele',
  'ferragens',
  'pedais',
  'pedal',
  'estantes',
  'baquetas',
  'baqueta',
  'acessorios',
  'acessorio',
  'pecas de reposicao',
  'baterias eletronicas',
  'bateria eletronica',
];

function normalizeToken(value?: string): string {
  return (value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Determina se o produto é compatível com as configurações "Bateria completa" e "Shell Pack".
 * Caixas avulsas, pratos, baquetas, ferragens, peles, pedais, acessórios e baterias eletrônicas não exibem Shell Pack.
 */
export function isProductShellPackCompatible(
  product: Pick<
    Product,
    'categoryName' | 'supportsShellPack' | 'purchaseConfigurations'
  > & { subcategory?: string; name?: string },
): boolean {
  const normCat = normalizeToken(product.categoryName);
  if (NON_DRUM_KIT_CATEGORY_TOKENS.includes(normCat)) {
    return false;
  }

  const combinedMeta = normalizeToken(
    `${product.categoryName || ''} ${product.subcategory || ''} ${product.name || ''}`,
  );
  if (combinedMeta.includes('eletronic') || combinedMeta.includes('digital drum')) {
    return false;
  }

  if (product.supportsShellPack === false) return false;
  if (product.supportsShellPack === true) return true;
  if (
    Array.isArray(product.purchaseConfigurations) &&
    product.purchaseConfigurations.includes('shell_pack')
  ) {
    return true;
  }

  return DRUM_KIT_CATEGORY_TOKENS.includes(normCat);
}

export interface ResolvedConfigurationPricing {
  configuration: PurchaseConfigurationType;
  label: string;
  shortLabel: string;
  cashPrice: number | null;
  cashPriceCents: number | null;
  originalPrice: number | null;
  originalPriceCents: number | null;
  hasPrice: boolean;
  isProvisionalPrice: boolean;
  maxNoInterestInstallments: number;
  maxWithInterestInstallments: number;
  noInterestPlans: NoInterestInstallmentPlan[];
  threeXPlan: NoInterestInstallmentPlan | null;
  withInterestPlans: WithInterestInstallmentPlan[];
  hasConfiguredInterestRate: boolean;
}

export function getEffectiveCashPrice(product: Product): {
  cashPrice: number | null;
  cashPriceCents: number | null;
  originalPrice: number | null;
  originalPriceCents: number | null;
  isProvisionalPrice: boolean;
} {
  const completeCents =
    typeof product.completePriceCents === 'number' && product.completePriceCents > 0
      ? Math.round(product.completePriceCents)
      : typeof product.completePrice === 'number' && product.completePrice > 0
        ? reaisToCents(product.completePrice)
        : typeof product.priceCents === 'number' && product.priceCents > 0
          ? Math.round(product.priceCents)
          : reaisToCents(product.price);

  const hasExplicitPrice = completeCents > 0;
  const resolvedBaseCents = hasExplicitPrice
    ? completeCents
    : DEFAULT_PRODUCT_PRICE_CENTS;
  const resolvedBaseReais = centsToReais(resolvedBaseCents);

  const isProvisionalPrice =
    typeof product.isProvisionalPrice === 'boolean'
      ? product.isProvisionalPrice
      : !hasExplicitPrice;

  const promoCents =
    typeof product.promotionalPriceCents === 'number' && product.promotionalPriceCents > 0
      ? Math.round(product.promotionalPriceCents)
      : typeof product.promotionalPrice === 'number' && product.promotionalPrice > 0
        ? reaisToCents(product.promotionalPrice)
        : 0;

  if (promoCents > 0 && promoCents < resolvedBaseCents) {
    return {
      cashPrice: centsToReais(promoCents),
      cashPriceCents: promoCents,
      originalPrice: resolvedBaseReais,
      originalPriceCents: resolvedBaseCents,
      isProvisionalPrice,
    };
  }

  return {
    cashPrice: resolvedBaseReais,
    cashPriceCents: resolvedBaseCents,
    originalPrice: null,
    originalPriceCents: null,
    isProvisionalPrice,
  };
}

export function resolveProductConfigurationPricing(
  product: Product,
  configuration: PurchaseConfigurationType = 'complete',
): ResolvedConfigurationPricing {
  const isKitCompatible = isProductShellPackCompatible(product);
  const safeConfig: PurchaseConfigurationType =
    isKitCompatible && configuration === 'shell_pack' ? 'shell_pack' : 'complete';

  const maxNoInterest = Math.max(
    1,
    product.maxNoInterestInstallments ?? DEFAULT_MAX_NO_INTEREST_INSTALLMENTS,
  );
  const maxWithInterest = Math.max(
    maxNoInterest + 1,
    product.maxWithInterestInstallments ?? DEFAULT_MAX_WITH_INTEREST_INSTALLMENTS,
  );

  let cashPrice: number | null = null;
  let cashPriceCents: number | null = null;
  let originalPrice: number | null = null;
  let originalPriceCents: number | null = null;
  let isProvisionalPrice = false;

  if (safeConfig === 'shell_pack') {
    const shellCents =
      typeof product.shellPackPriceCents === 'number' && product.shellPackPriceCents > 0
        ? Math.round(product.shellPackPriceCents)
        : typeof product.shellPackPrice === 'number' && product.shellPackPrice > 0
          ? reaisToCents(product.shellPackPrice)
          : 0;
    if (shellCents > 0) {
      cashPriceCents = shellCents;
      cashPrice = centsToReais(shellCents);
    }
  } else {
    const resolved = getEffectiveCashPrice(product);
    cashPrice = resolved.cashPrice;
    cashPriceCents = resolved.cashPriceCents;
    originalPrice = resolved.originalPrice;
    originalPriceCents = resolved.originalPriceCents;
    isProvisionalPrice = resolved.isProvisionalPrice;
  }

  const validCashPrice = typeof cashPrice === 'number' && cashPrice > 0 ? cashPrice : null;
  const validCashCents =
    typeof cashPriceCents === 'number' && cashPriceCents > 0 ? cashPriceCents : null;
  const hasPrice = validCashPrice !== null && validCashCents !== null;

  const noInterestPlans =
    hasPrice
      ? buildNoInterestPlans(validCashPrice, maxNoInterest, validCashCents)
      : [];
  const threeXPlan =
    noInterestPlans.find((p) => p.installments === maxNoInterest) ||
    noInterestPlans[noInterestPlans.length - 1] ||
    null;

  const hasConfiguredInterestRate =
    typeof product.interestRatePercent === 'number' &&
    Number.isFinite(product.interestRatePercent) &&
    product.interestRatePercent > 0;

  const withInterestPlans =
    hasPrice
      ? buildWithInterestPlans(
          validCashPrice,
          product.interestRatePercent,
          maxNoInterest + 1,
          maxWithInterest,
        )
      : [];

  return {
    configuration: safeConfig,
    label:
      safeConfig === 'shell_pack'
        ? 'Shell Pack — somente os tambores'
        : isKitCompatible
          ? 'Bateria completa'
          : 'Condição comercial',
    shortLabel:
      safeConfig === 'shell_pack'
        ? 'Shell Pack'
        : isKitCompatible
          ? 'Bateria completa'
          : 'Valor à vista',
    cashPrice: validCashPrice,
    cashPriceCents: validCashCents,
    originalPrice,
    originalPriceCents,
    hasPrice,
    isProvisionalPrice,
    maxNoInterestInstallments: maxNoInterest,
    maxWithInterestInstallments: maxWithInterest,
    noInterestPlans,
    threeXPlan,
    withInterestPlans,
    hasConfiguredInterestRate,
  };
}
