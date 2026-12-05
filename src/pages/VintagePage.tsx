import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { ProductCard } from '@/src/components/ProductCard';
import { useCatalog } from '@/src/hooks/useCatalog';
import { buildWhatsAppUrl } from '@/src/utils/whatsapp';

export function VintagePage() {
  const { data, loading } = useCatalog();
  const [searchParams] = useSearchParams();
  const initialFilter = (searchParams.get('tipo') as 'Todos' | 'Seminovo' | 'Vintage') || 'Todos';
  const [filterType, setFilterType] = useState<'Todos' | 'Seminovo' | 'Vintage'>(initialFilter);

  const items = useMemo(() => {
    const list = (data?.products ?? []).filter(
      (p) => p.condition === 'Seminovo' || p.condition === 'Vintage' || p.isRareOrVintage,
    );
    if (filterType === 'Seminovo') return list.filter((p) => p.condition === 'Seminovo');
    if (filterType === 'Vintage') {
      return list.filter((p) => p.condition === 'Vintage' || p.isRareOrVintage);
    }
    return list;
  }, [data?.products, filterType]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="border-b border-zinc-800 pb-6 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-wider text-red-400">
            Curadoria Especializada · JM Drums ABC
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
            Mercado de Seminovos &amp; Vintage
          </h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Instrumentos usados revisados e peças raras de época com registro honesto de conservação, marcas de uso e ano de fabricação somente quando comprovado.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#141418] border border-zinc-800 rounded-lg self-start">
          {(['Todos', 'Seminovo', 'Vintage'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterType(tab)}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filterType === tab
                  ? 'bg-red-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab === 'Todos' ? 'Todos' : tab === 'Seminovo' ? 'Seminovos' : 'Vintage / Raros'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-80 rounded-lg bg-[#141418] border border-zinc-800 animate-pulse"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="p-12 rounded-lg border border-zinc-800 bg-[#141418] text-center space-y-4">
          <h2 className="font-display text-2xl font-bold text-white">
            Nenhum item nesta seleção no momento
          </h2>
          <p className="text-sm text-zinc-400 max-w-md mx-auto">
            Nosso acervo de baterias seminovas e vintage gira rapidamente. Consulte diretamente a loja para saber o que acabou de entrar na bancada.
          </p>
          <a
            href={buildWhatsAppUrl({
              context: 'availability_check',
              productName: 'Acervo Seminovos e Vintage',
              originScreen: '/vintage',
            })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold"
          >
            <MessageCircle className="w-4 h-4" />
            Consultar acervo pelo WhatsApp
          </a>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((product) => (
            <div key={product.id} className="space-y-2">
              <ProductCard product={product} />
              {(product.usageMarks || product.isRareOrVintage) && (
                <div className="px-3 py-2 rounded-md border border-zinc-800/80 bg-[#111115] text-xs text-zinc-400 space-y-0.5">
                  <div className="flex items-center justify-between text-zinc-300 font-medium">
                    <span>{product.isRareOrVintage ? 'Peça rara / vintage' : 'Seminovo revisado'}</span>
                    <span className="tabular-nums">
                      {product.yearKnown && product.year ? `Ano ${product.year}` : 'Ano não informado'}
                    </span>
                  </div>
                  {product.usageMarks && (
                    <p className="text-zinc-500 line-clamp-2">{product.usageMarks}</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
