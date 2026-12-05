import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { ResilientImage } from '@/src/components/ResilientImage';
import type { Product } from '@/src/types/domain';

interface ProductCardProps {
  product: Product;
  isFavorite?: boolean;
  onToggleFavorite?: (product: Product) => void;
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
}

export function ProductCard({
  product,
  isFavorite = false,
  onToggleFavorite,
}: ProductCardProps) {
  return (
    <article className="group border border-zinc-800/90 bg-[#141418] rounded-lg overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-zinc-700">
      <div className="relative aspect-[4/3] bg-zinc-950 overflow-hidden">
        <Link to={`/produto/${product.id}`} className="block w-full h-full">
          <ResilientImage
            src={product.imageUrls[0]}
            alt={product.name}
            fallbackTitle={product.name}
            className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
              product.imageUrls[0]?.includes('Screenshot_') ? 'object-[50%_45%]' : ''
            }`}
          />
        </Link>

        {onToggleFavorite && (
          <button
            type="button"
            onClick={() => onToggleFavorite(product)}
            aria-label={isFavorite ? 'Remover dos favoritos' : 'Salvar nos favoritos'}
            className={`absolute top-3 right-3 p-2 rounded-md border transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center ${
              isFavorite
                ? 'bg-red-600 border-red-500 text-white'
                : 'bg-zinc-950/85 border-zinc-700 text-zinc-300 hover:text-white'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div className="space-y-1.5">
          {/* Unboxed typographic metadata per Zero-Pill Discipline */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
            <span className="font-medium text-zinc-300">{product.brandName}</span>
            <span aria-hidden="true">·</span>
            <span>{product.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span>{product.condition}</span>
            {product.isDemo && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-400">Demonstração</span>
              </>
            )}
          </div>

          <Link to={`/produto/${product.id}`} className="block">
            <h3 className="text-base font-semibold text-zinc-100 group-hover:text-white line-clamp-2 leading-snug">
              {product.name}
            </h3>
          </Link>
        </div>

        <div className="pt-2 border-t border-zinc-800/80 flex items-center justify-between gap-3">
          <div className="tabular-nums">
            {product.showPrice && product.price > 0 ? (
              product.promotionalPrice &&
              product.promotionalPrice > 0 &&
              product.promotionalPrice < product.price ? (
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-semibold text-white font-mono">
                    {formatCurrencyBRL(product.promotionalPrice)}
                  </span>
                  <span className="text-[11px] text-zinc-500 line-through font-mono">
                    {formatCurrencyBRL(product.price)}
                  </span>
                </div>
              ) : (
                <span className="text-sm font-semibold text-white font-mono">
                  {formatCurrencyBRL(product.price)}
                </span>
              )
            ) : (
              <span className="text-xs font-medium text-zinc-400">Valor sob consulta</span>
            )}
          </div>

          <span
            className={`text-xs font-medium whitespace-nowrap ${
              product.commercialStatus === 'Reservado'
                ? 'text-amber-400'
                : product.commercialStatus === 'Vendido' || !product.available
                  ? 'text-zinc-500'
                  : 'text-emerald-400'
            }`}
          >
            {product.commercialStatus
              ? product.commercialStatus
              : product.available
                ? 'Disponível'
                : 'Indisponível'}
          </span>
        </div>
      </div>
    </article>
  );
}
