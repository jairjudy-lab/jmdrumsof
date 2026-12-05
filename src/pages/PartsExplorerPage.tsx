import { useMemo, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { ProductCard } from '@/src/components/ProductCard';
import { QuoteModal } from '@/src/components/QuoteModal';
import { PART_ZONES } from '@/src/config/store';
import { useCatalog } from '@/src/hooks/useCatalog';
import type { PartZone } from '@/src/types/domain';
import { buildWhatsAppUrl } from '@/src/utils/whatsapp';

const HOTSPOTS: { id: PartZone; x: number; y: number; label: string }[] = [
  { id: 'pratos', x: 140, y: 95, label: 'Pratos' },
  { id: 'tons', x: 255, y: 155, label: 'Tons' },
  { id: 'peles', x: 350, y: 150, label: 'Peles' },
  { id: 'aros', x: 245, y: 198, label: 'Aros' },
  { id: 'caixa', x: 185, y: 240, label: 'Caixa' },
  { id: 'esteiras', x: 185, y: 272, label: 'Esteiras' },
  { id: 'bumbo', x: 300, y: 285, label: 'Bumbo' },
  { id: 'canecas', x: 345, y: 270, label: 'Canecas' },
  { id: 'pedais', x: 300, y: 360, label: 'Pedais' },
  { id: 'surdos', x: 425, y: 255, label: 'Surdos' },
  { id: 'pes', x: 425, y: 345, label: 'Pés' },
  { id: 'ferragens', x: 125, y: 255, label: 'Ferragens' },
];

export function PartsExplorerPage() {
  const { data } = useCatalog();
  const [selectedZone, setSelectedZone] = useState<PartZone>('caixa');
  const [quoteOpen, setQuoteOpen] = useState(false);

  const activeZoneMeta = useMemo(
    () => PART_ZONES.find((z) => z.id === selectedZone) || PART_ZONES[0],
    [selectedZone],
  );

  const relatedProducts = useMemo(() => {
    const products = data?.products ?? [];
    return products.filter(
      (p) =>
        p.partZone === selectedZone ||
        p.categoryName.toLowerCase() === activeZoneMeta.categoryHint.toLowerCase(),
    );
  }, [data?.products, selectedZone, activeZoneMeta]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <div className="border-b border-zinc-800 pb-6 space-y-2">
        <p className="text-xs font-medium uppercase tracking-wider text-red-400">
          Identificador Interativo · Arquitetura Modular
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
          Explorador de Peças JM Drums
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl">
          Selecione qualquer componente na ilustração da bateria acústica ou na lista abaixo para encontrar peças de reposição, ferragens e instrumentos compatíveis no catálogo.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Interactive SVG Acoustic Kit Diagram */}
        <div className="lg:col-span-7 rounded-xl border border-zinc-800 bg-[#121216] p-4 sm:p-6">
          <svg
            viewBox="0 0 560 400"
            className="w-full h-auto select-none"
            role="img"
            aria-label="Diagrama interativo de bateria acústica para seleção de peças"
          >
            {/* Stage Floor */}
            <ellipse cx="285" cy="365" rx="235" ry="22" fill="#18181D" stroke="#27272A" />

            {/* Cymbal Stands & Cymbals (Pratos / Ferragens) */}
            <line x1="125" y1="95" x2="125" y2="355" stroke="#A1A1AA" strokeWidth="4" />
            <line x1="125" y1="355" x2="100" y2="375" stroke="#71717A" strokeWidth="3" />
            <line x1="125" y1="355" x2="150" y2="375" stroke="#71717A" strokeWidth="3" />
            <ellipse cx="140" cy="95" rx="56" ry="12" fill="#D4A34F" opacity="0.88" stroke="#FDE68A" />

            <line x1="455" y1="105" x2="455" y2="355" stroke="#A1A1AA" strokeWidth="4" />
            <ellipse cx="445" cy="105" rx="64" ry="13" fill="#D4A34F" opacity="0.88" stroke="#FDE68A" />

            {/* Rack Toms */}
            <rect x="215" y="135" width="76" height="62" rx="8" fill="#7F1D1D" stroke="#E4E4E7" strokeWidth="2.5" />
            <ellipse cx="253" cy="135" rx="38" ry="8" fill="#F4F4F5" stroke="#D4D4D8" strokeWidth="2" />

            <rect x="305" y="130" width="84" height="68" rx="8" fill="#7F1D1D" stroke="#E4E4E7" strokeWidth="2.5" />
            <ellipse cx="347" cy="130" rx="42" ry="9" fill="#F4F4F5" stroke="#D4D4D8" strokeWidth="2" />

            {/* Floor Tom (Surdos & Pés) */}
            <rect x="385" y="210" width="86" height="105" rx="8" fill="#7F1D1D" stroke="#E4E4E7" strokeWidth="2.5" />
            <ellipse cx="428" cy="210" rx="43" ry="9" fill="#F4F4F5" stroke="#D4D4D8" strokeWidth="2" />
            <line x1="395" y1="312" x2="388" y2="365" stroke="#A1A1AA" strokeWidth="3.5" />
            <line x1="462" y1="312" x2="468" y2="365" stroke="#A1A1AA" strokeWidth="3.5" />

            {/* Bass Drum (Bumbo, Canecas, Pedais) */}
            <circle cx="300" cy="285" r="76" fill="#18181B" stroke="#E4E4E7" strokeWidth="6" />
            <circle cx="300" cy="285" r="64" fill="#111114" stroke="#DC2626" strokeWidth="2" />
            <rect x="288" y="340" width="24" height="32" rx="4" fill="#3F3F46" stroke="#E4E4E7" strokeWidth="1.5" />

            {/* Snare Drum (Caixa & Esteira) */}
            <rect x="145" y="218" width="82" height="44" rx="6" fill="#27272A" stroke="#E4E4E7" strokeWidth="2.5" />
            <ellipse cx="186" cy="218" rx="41" ry="8" fill="#FAFAFA" stroke="#D4D4D8" strokeWidth="2" />
            <line x1="160" y1="264" x2="212" y2="264" stroke="#F59E0B" strokeWidth="2" strokeDasharray="3 2" />
            <line x1="186" y1="264" x2="186" y2="362" stroke="#A1A1AA" strokeWidth="4" />

            {/* Interactive Hotspots */}
            {HOTSPOTS.map((spot) => {
              const active = selectedZone === spot.id;
              return (
                <g
                  key={spot.id}
                  onClick={() => setSelectedZone(spot.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={spot.x}
                    cy={spot.y}
                    r={active ? 16 : 12}
                    fill={active ? '#DC2626' : '#09090B'}
                    fillOpacity={active ? 0.95 : 0.82}
                    stroke={active ? '#FFFFFF' : '#EF4444'}
                    strokeWidth="2"
                  />
                  <text
                    x={spot.x}
                    y={spot.y - 18}
                    textAnchor="middle"
                    fill={active ? '#FFFFFF' : '#D4D4D8'}
                    fontSize="11"
                    fontWeight={active ? '700' : '500'}
                  >
                    {spot.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Component Selector + Detail Panel */}
        <div className="lg:col-span-5 space-y-6">
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {PART_ZONES.map((zone) => {
              const active = selectedZone === zone.id;
              return (
                <button
                  key={zone.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedZone(zone.id)}
                  className={`px-3 py-2.5 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap truncate ${
                    active
                      ? 'bg-red-600 border-red-500 text-white'
                      : 'bg-[#141418] border-zinc-800 text-zinc-300 hover:border-zinc-700 hover:text-white'
                  }`}
                >
                  {zone.label}
                </button>
              );
            })}
          </div>

          <div className="p-6 rounded-xl border border-zinc-800 bg-[#141418] space-y-4">
            <div className="space-y-1">
              <p className="text-xs font-mono text-red-400">
                Componente selecionado
              </p>
              <h2 className="font-display text-3xl font-bold text-white">
                {activeZoneMeta.label}
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                {activeZoneMeta.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={buildWhatsAppUrl({
                  context: 'technical_question',
                  productName: `Peça / Componente: ${activeZoneMeta.label}`,
                  originScreen: '/pecas',
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Consultar peça no WhatsApp
              </a>
              <button
                type="button"
                onClick={() => setQuoteOpen(true)}
                className="px-4 py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors"
              >
                Solicitar orçamento de peça
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Matching Catalog Items */}
      <section className="space-y-6 pt-4 border-t border-zinc-800/80">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Itens relacionados a {activeZoneMeta.label}
            </h2>
            <p className="text-xs text-zinc-400">
              Produtos cadastrados no sistema vinculados a este componente.
            </p>
          </div>
          <span className="text-xs font-mono text-zinc-400 tabular-nums">
            {relatedProducts.length} encontrados
          </span>
        </div>

        {relatedProducts.length === 0 ? (
          <div className="p-8 rounded-lg border border-zinc-800 bg-[#141418] text-sm text-zinc-400">
            Nenhum item específico cadastrado nesta zona no momento. Utilize o botão de orçamento ou WhatsApp acima para verificar disponibilidade em estoque físico na loja.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      <QuoteModal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        defaultSubject={`Consulta de peça: ${activeZoneMeta.label}`}
      />
    </div>
  );
}
