import type { ReactNode } from 'react';
import {
  AlertTriangle,
  Award,
  Disc,
  Info,
  Layers,
  Palette,
  ShieldCheck,
  Tag,
  Wrench,
} from 'lucide-react';
import type { Product } from '@/src/types/domain';

interface ProductTechnicalSheetProps {
  product: Product;
}

interface ParsedHardwareEntry {
  label?: string;
  value: string;
}

function parseStructuredList(raw?: string): ParsedHardwareEntry[] {
  if (!raw || raw.trim() === '' || raw.trim() === 'Não informado') return [];
  return raw
    .split(/\s*·\s*|\s*;\s*|\n+/)
    .map((part) => part.trim().replace(/\.$/, ''))
    .filter(Boolean)
    .map((item) => {
      const colonIdx = item.indexOf(':');
      if (colonIdx > 1 && colonIdx < 42) {
        const label = item.slice(0, colonIdx).trim();
        const value = item.slice(colonIdx + 1).trim();
        if (label && value) {
          return { label, value };
        }
      }
      return { value: item };
    });
}

function deriveFinishType(finishAndColor?: string, color?: string): string | null {
  const cleanFinish = finishAndColor?.trim();
  if (!cleanFinish || cleanFinish === 'Não informado') return null;
  const cleanColor = color?.trim();
  if (!cleanColor || cleanColor === 'Não informado') return cleanFinish;

  const finishLower = cleanFinish.toLowerCase();
  const colorLower = cleanColor.toLowerCase();
  if (finishLower !== colorLower && finishLower.endsWith(` ${colorLower}`)) {
    const base = cleanFinish.slice(0, cleanFinish.length - cleanColor.length).trim();
    if (base.length >= 3) return base;
  }
  return cleanFinish;
}

interface SpecSectionCardProps {
  indexLabel: string;
  title: string;
  icon: ReactNode;
  children: ReactNode;
  fullWidth?: boolean;
  tone?: 'default' | 'highlight';
}

function SpecSectionCard({
  indexLabel,
  title,
  icon,
  children,
  fullWidth = false,
  tone = 'default',
}: SpecSectionCardProps) {
  return (
    <section
      className={`rounded-xl border p-5 sm:p-6 space-y-4 ${
        fullWidth ? 'md:col-span-2' : ''
      } ${
        tone === 'highlight'
          ? 'border-amber-600/50 bg-[#151311]'
          : 'border-zinc-800/90 bg-[#111115]'
      }`}
    >
      <header className="flex items-center justify-between gap-3 pb-3 border-b border-zinc-800/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
              tone === 'highlight'
                ? 'border-amber-500/35 bg-amber-500/10 text-amber-400'
                : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400'
            }`}
          >
            {icon}
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold tracking-wide text-white uppercase truncate">
              {title}
            </h3>
          </div>
        </div>
        <span
          className={`font-mono text-xs tabular-nums shrink-0 ${
            tone === 'highlight' ? 'text-amber-400/90' : 'text-cyan-400/80'
          }`}
        >
          {indexLabel}
        </span>
      </header>

      {children}
    </section>
  );
}

export function ProductTechnicalSheet({ product }: ProductTechnicalSheetProps) {
  const periodValue =
    product.yearKnown && product.year
      ? String(product.year)
      : product.manufacturingPeriod && product.manufacturingPeriod !== 'Não informado'
        ? product.manufacturingPeriod
        : 'Não informado';

  const measurements = (product.componentMeasurements ?? []).filter(
    (m) => m && (m.component || m.diameter || m.depth),
  );
  const hardwareEntries = parseStructuredList(product.hardwareAndAccessories);
  const legacySpecEntries =
    measurements.length === 0 && hardwareEntries.length === 0 && !product.shellMaterial
      ? parseStructuredList(product.specs)
      : [];

  const finishType = deriveFinishType(product.finishAndColor, product.color);
  const colorValue =
    product.color && product.color !== 'Não informado' ? product.color : null;

  const conservationLabel = product.conservationState
    ? `${product.conservationState} (${product.condition})`
    : product.condition;

  const hasObservations = Boolean(product.importantNotes?.trim());

  return (
    <section
      aria-labelledby="ficha-tecnica-oficial-title"
      className="rounded-2xl border border-zinc-800/90 bg-[#0B0B0F] p-5 sm:p-7 lg:p-8 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-zinc-800/90">
        <div className="space-y-1.5">
          <p className="text-xs font-mono tracking-wider uppercase text-cyan-400">
            Acoustic Apex Precision · Documentação Técnica
          </p>
          <h2
            id="ficha-tecnica-oficial-title"
            className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight"
          >
            Ficha Técnica Oficial
          </h2>
        </div>
        <p className="text-xs text-zinc-400">
          Especificações verificadas sem acréscimos fictícios
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
        {/* 1. IDENTIFICAÇÃO */}
        <SpecSectionCard
          indexLabel="01"
          title="Identificação"
          icon={<Tag className="w-4 h-4" />}
        >
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3.5 text-sm">
            <div>
              <dt className="text-xs text-zinc-400">Marca</dt>
              <dd className="text-zinc-100 font-semibold mt-0.5">{product.brandName}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-400">Modelo</dt>
              <dd className="text-zinc-100 font-medium mt-0.5">{product.model}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-400">Categoria</dt>
              <dd className="text-zinc-200 mt-0.5">
                {product.categoryName}
                {product.subcategory ? ` · ${product.subcategory}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-400">Período</dt>
              <dd className="text-cyan-300 font-mono text-xs sm:text-sm tabular-nums mt-0.5">
                {periodValue}
              </dd>
            </div>
          </dl>
        </SpecSectionCard>

        {/* 2. CONSTRUÇÃO */}
        <SpecSectionCard
          indexLabel="02"
          title="Construção"
          icon={<Layers className="w-4 h-4" />}
        >
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-zinc-400">Material dos cascos</dt>
              <dd className="text-zinc-100 font-medium mt-0.5 leading-relaxed">
                {product.shellMaterial && product.shellMaterial !== 'Não informado'
                  ? product.shellMaterial
                  : 'Não informado na ficha técnica'}
              </dd>
            </div>
            <div className="pt-2 border-t border-zinc-800/70 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
              <span>Classificação: {product.condition}</span>
              {product.isRareOrVintage && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-cyan-300">Instrumento vintage / época</span>
                </>
              )}
            </div>
          </dl>
        </SpecSectionCard>

        {/* 3. CONFIGURAÇÃO */}
        <SpecSectionCard
          indexLabel="03"
          title="Configuração"
          icon={<Disc className="w-4 h-4" />}
          fullWidth
        >
          {measurements.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {measurements.map((m, idx) => {
                const dimText = [m.diameter, m.depth].filter(Boolean).join(' × ');
                return (
                  <div
                    key={`${m.component}-${idx}`}
                    className="rounded-lg border border-zinc-800/90 bg-[#17171D] p-3.5 flex flex-col justify-between gap-1.5"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm font-semibold text-white">{m.component}</span>
                      <span className="font-mono text-sm font-semibold text-cyan-300 tabular-nums shrink-0">
                        {dimText || 'Sob consulta'}
                      </span>
                    </div>
                    {m.notes && (
                      <p className="text-xs text-zinc-400 leading-relaxed">{m.notes}</p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : legacySpecEntries.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {legacySpecEntries.map((entry, idx) => (
                <div
                  key={`spec-${idx}`}
                  className="rounded-lg border border-zinc-800/90 bg-[#17171D] px-3.5 py-2.5 text-xs text-zinc-200"
                >
                  {entry.label ? (
                    <>
                      <span className="text-zinc-400">{entry.label}: </span>
                      <span className="font-medium text-white">{entry.value}</span>
                    </>
                  ) : (
                    entry.value
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-zinc-400">
              Medidas individuais não especificadas para este item.
            </p>
          )}
        </SpecSectionCard>

        {/* 4. FERRAGENS */}
        <SpecSectionCard
          indexLabel="04"
          title="Ferragens"
          icon={<Wrench className="w-4 h-4" />}
        >
          {hardwareEntries.length > 0 ? (
            <ul className="space-y-2.5 text-sm">
              {hardwareEntries.map((item, idx) => (
                <li
                  key={`hw-${idx}`}
                  className="flex items-start justify-between gap-3 pb-2 border-b border-zinc-800/60 last:border-b-0 last:pb-0"
                >
                  {item.label ? (
                    <>
                      <span className="text-xs text-zinc-400 pt-0.5">{item.label}</span>
                      <span className="text-xs sm:text-sm text-zinc-100 font-medium text-right">
                        {item.value}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs sm:text-sm text-zinc-200 leading-relaxed">
                      {item.value}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-zinc-400">
              Ferragens e componentes conforme configuração original do anúncio.
            </p>
          )}
        </SpecSectionCard>

        {/* 5. ACABAMENTO */}
        <SpecSectionCard
          indexLabel="05"
          title="Acabamento"
          icon={<Palette className="w-4 h-4" />}
        >
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-zinc-400">Revestimento / Tipo</dt>
              <dd className="text-zinc-100 font-medium mt-0.5">
                {finishType || 'Não informado'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-400">Cor</dt>
              <dd className="text-zinc-100 font-medium mt-0.5">
                {colorValue || 'Não informada'}
              </dd>
            </div>
          </dl>
        </SpecSectionCard>

        {/* 6. ORIGINALIDADE */}
        <SpecSectionCard
          indexLabel="06"
          title="Originalidade"
          icon={<ShieldCheck className="w-4 h-4" />}
        >
          <p className="text-sm text-zinc-200 leading-relaxed">
            {product.originality && product.originality.trim() !== ''
              ? product.originality
              : 'Originalidade verificada presencialmente no showroom JM Drums ABC.'}
          </p>
        </SpecSectionCard>

        {/* 7. CONSERVAÇÃO */}
        <SpecSectionCard
          indexLabel="07"
          title="Conservação"
          icon={<Award className="w-4 h-4" />}
        >
          <div className="space-y-2.5 text-sm">
            <div>
              <span className="text-xs text-zinc-400 block">Estado do instrumento</span>
              <span className="text-zinc-100 font-semibold mt-0.5 inline-block">
                {conservationLabel}
              </span>
            </div>
            {product.usageMarks && (
              <div className="pt-2 border-t border-zinc-800/70">
                <span className="text-xs text-zinc-400 block">Marcas e detalhes visuais</span>
                <p className="text-xs sm:text-sm text-zinc-300 mt-0.5 leading-relaxed">
                  {product.usageMarks}
                </p>
              </div>
            )}
          </div>
        </SpecSectionCard>

        {/* 8. OBSERVAÇÕES (somente quando existentes) */}
        {hasObservations && (
          <SpecSectionCard
            indexLabel="08"
            title="Observações"
            icon={
              product.importantNotes?.toLowerCase().includes('não é a original') ||
              product.importantNotes?.toLowerCase().includes('estilo ludwig') ? (
                <AlertTriangle className="w-4 h-4" />
              ) : (
                <Info className="w-4 h-4" />
              )
            }
            fullWidth
            tone="highlight"
          >
            <p className="text-sm text-amber-100 leading-relaxed">{product.importantNotes}</p>
          </SpecSectionCard>
        )}
      </div>
    </section>
  );
}
