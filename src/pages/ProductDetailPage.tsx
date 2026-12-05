import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Maximize2,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import { formatCurrencyBRL, ProductCard } from '@/src/components/ProductCard';
import { ProductTechnicalSheet } from '@/src/components/ProductTechnicalSheet';
import { QuoteModal } from '@/src/components/QuoteModal';
import { ResilientImage } from '@/src/components/ResilientImage';
import { useAuth } from '@/src/contexts/AuthContext';
import { useCatalog } from '@/src/hooks/useCatalog';
import {
  fetchProductById,
  fetchUserFavorites,
  incrementProductView,
  toggleFavoriteProduct,
} from '@/src/services/firestoreService';
import type { Favorite, Product } from '@/src/types/domain';
import { buildWhatsAppUrl } from '@/src/utils/whatsapp';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useCatalog();
  const { firebaseUser } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [favorites, setFavorites] = useState<Favorite[]>([]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    fetchProductById(id)
      .then((found) => {
        setProduct(found);
        setActiveImgIdx(0);
        if (found && firebaseUser && !found.isDemo) {
          incrementProductView(found);
        }
      })
      .finally(() => setLoading(false));
  }, [id, firebaseUser]);

  useEffect(() => {
    if (!firebaseUser) return;
    fetchUserFavorites(firebaseUser.uid)
      .then(setFavorites)
      .catch(() => {});
  }, [firebaseUser]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-96 rounded-xl bg-[#141418] border border-zinc-800 animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-white">
          Produto não encontrado
        </h1>
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-red-600 text-white text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar ao Catálogo
        </Link>
      </div>
    );
  }

  const isFav = favorites.some((f) => f.productId === product.id);
  const activeImg = product.imageUrls[activeImgIdx] || product.imageUrls[0];

  const handleToggleFav = async () => {
    if (!firebaseUser || product.isDemo) return;
    const existing = favorites.find((f) => f.productId === product.id);
    const added = await toggleFavoriteProduct(firebaseUser.uid, product.id, existing);
    if (added) {
      setFavorites((prev) => [
        ...prev,
        {
          id: `${firebaseUser.uid}_${product.id}`,
          userId: firebaseUser.uid,
          productId: product.id,
          createdAt: new Date().toISOString(),
        },
      ]);
    } else {
      setFavorites((prev) => prev.filter((f) => f.productId !== product.id));
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: `${product.brandName} ${product.model} — JM Drums ABC`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Ignore clipboard deny
    }
  };

  const whatsappHref = buildWhatsAppUrl({
    context: product.available ? 'product_interest' : 'availability_check',
    productName: product.name,
    brand: product.brandName,
    model: product.model,
    condition: product.condition,
    originScreen: `/produto/${product.id}`,
  });

  const related = (data?.products ?? [])
    .filter(
      (p) =>
        p.id !== product.id &&
        (p.categoryName === product.categoryName || p.brandName === product.brandName),
    )
    .slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-16">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/catalogo"
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          Voltar ao Catálogo
        </Link>

        <div className="flex items-center gap-2">
          {firebaseUser && !product.isDemo && (
            <button
              type="button"
              onClick={handleToggleFav}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                isFav
                  ? 'bg-red-600 border-red-500 text-white'
                  : 'border-zinc-800 bg-[#141418] text-zinc-300 hover:text-white'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
              {isFav ? 'Favoritado' : 'Favoritar'}
            </button>
          )}
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-zinc-800 bg-[#141418] text-xs font-medium text-zinc-300 hover:text-white transition-colors"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
            {copiedLink ? 'Link copiado' : 'Compartilhar'}
          </button>
        </div>
      </div>

      {/* Main Contiguous PDP Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Gallery */}
        <div className="lg:col-span-7 space-y-3">
          <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-zinc-800 bg-[#141418] group">
            <ResilientImage
              src={activeImg}
              alt={product.name}
              fallbackTitle={product.name}
              className={`w-full h-full object-cover ${
                activeImg?.includes('Screenshot_') ? 'object-[50%_45%]' : ''
              }`}
            />
            {activeImg && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Ampliar fotografia"
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-950/85 border border-zinc-700 text-xs font-medium text-zinc-200 hover:text-white"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                Ampliar
              </button>
            )}
            {product.imageMetadata?.[activeImgIdx]?.componentTag && (
              <div className="absolute bottom-3 left-3 px-3 py-1.5 rounded-md bg-zinc-950/85 border border-zinc-800 text-xs text-zinc-200 max-w-[65%] truncate">
                {product.imageMetadata[activeImgIdx].componentTag}
              </div>
            )}
          </div>

          {product.imageMetadata?.[activeImgIdx]?.visualNotes && (
            <p className="text-xs text-zinc-400 px-1">
              {product.imageMetadata[activeImgIdx].visualNotes}
            </p>
          )}

          {product.imageUrls.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
              {product.imageUrls.map((url, idx) => (
                <button
                  key={`${url}-${idx}`}
                  type="button"
                  onClick={() => setActiveImgIdx(idx)}
                  title={product.imageMetadata?.[idx]?.componentTag || `Foto ${idx + 1}`}
                  className={`aspect-[4/3] rounded-md overflow-hidden border transition-colors ${
                    activeImgIdx === idx
                      ? 'border-red-600'
                      : 'border-zinc-800 opacity-70 hover:opacity-100'
                  }`}
                >
                  <ResilientImage
                    src={url}
                    alt={`${product.name} - ${product.imageMetadata?.[idx]?.componentTag || `foto ${idx + 1}`}`}
                    className={`w-full h-full object-cover ${
                      url.includes('Screenshot_') ? 'object-[50%_45%]' : ''
                    }`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Purchase & Technical Module */}
        <div className="lg:col-span-5 space-y-6 p-6 rounded-xl border border-zinc-800 bg-[#141418]">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
              <span className="font-semibold text-zinc-200">{product.brandName}</span>
              <span aria-hidden="true">·</span>
              <span>{product.categoryName}</span>
              <span aria-hidden="true">·</span>
              <span>{product.condition}</span>
              {product.isDemo && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-400">Item de demonstração</span>
                </>
              )}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight [text-wrap:balance]">
              {product.name}
            </h1>
            <p className="text-sm text-zinc-400">Modelo: {product.model}</p>
          </div>

          <div className="py-4 border-y border-zinc-800 space-y-2">
            <div className="flex items-baseline justify-between gap-4">
              <div className="tabular-nums">
                {product.showPrice && product.price > 0 ? (
                  product.promotionalPrice &&
                  product.promotionalPrice > 0 &&
                  product.promotionalPrice < product.price ? (
                    <div className="space-y-0.5">
                      <p className="font-mono text-2xl font-bold text-white">
                        {formatCurrencyBRL(product.promotionalPrice)}
                      </p>
                      <p className="text-xs text-zinc-500 line-through font-mono">
                        De {formatCurrencyBRL(product.price)}
                      </p>
                    </div>
                  ) : (
                    <p className="font-mono text-2xl font-bold text-white">
                      {formatCurrencyBRL(product.price)}
                    </p>
                  )
                ) : (
                  <p className="text-base font-semibold text-zinc-200">
                    Valor sob consulta
                  </p>
                )}
              </div>
              <span
                className={`text-xs font-semibold ${
                  product.commercialStatus === 'Reservado'
                    ? 'text-amber-400'
                    : product.commercialStatus === 'Vendido' || !product.available
                      ? 'text-zinc-500'
                      : 'text-emerald-400'
                }`}
              >
                {product.commercialStatus === 'Reservado'
                  ? 'Reservado'
                  : product.commercialStatus === 'Vendido'
                    ? 'Vendido'
                    : product.available
                      ? 'Disponível no showroom'
                      : 'Indisponível no momento'}
              </span>
            </div>
            {product.paymentConditions && (
              <p className="text-xs text-zinc-400">
                Condições de pagamento: {product.paymentConditions}
              </p>
            )}
          </div>

          {product.importantNotes && (
            <div className="p-3.5 rounded-lg border border-amber-700/70 bg-amber-950/30 flex items-start gap-2.5 text-xs text-amber-200">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="font-semibold text-amber-100">Observação importante</p>
                <p className="leading-relaxed">{product.importantNotes}</p>
              </div>
            </div>
          )}

          {/* Descrição comercial curta, separada da ficha técnica */}
          <div className="space-y-1.5 text-sm text-zinc-300 leading-relaxed">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
              Sobre o instrumento
            </h2>
            <p className="whitespace-pre-line">{product.description}</p>
          </div>

          <div className="flex flex-col gap-3 pt-2">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              {product.available
                ? 'Solicitar informações pelo WhatsApp'
                : 'Consultar disponibilidade pelo WhatsApp'}
            </a>
            <button
              type="button"
              onClick={() => setQuoteOpen(true)}
              className="w-full px-5 py-3 rounded-md bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-colors"
            >
              Solicitar orçamento com protocolo
            </button>
          </div>
        </div>
      </div>

      {/* Novo Padrão Visual Oficial das Fichas Técnicas */}
      <ProductTechnicalSheet product={product} />

      {/* Related Products */}
      {related.length > 0 && (
        <section className="space-y-6 pt-6 border-t border-zinc-800/80">
          <h2 className="font-display text-2xl font-bold text-white">
            Produtos Relacionados
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Zoom Lightbox */}
      {zoomOpen && activeImg && (
        <div
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Fechar ampliação"
            className="absolute top-4 right-4 p-2.5 rounded-md bg-zinc-900 border border-zinc-700 text-white hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>

          {product.imageUrls.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Foto anterior"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImgIdx((prev) =>
                    prev === 0 ? product.imageUrls.length - 1 : prev - 1,
                  );
                }}
                className="absolute left-4 top-1/2 -translate-y-1/2 p-2.5 rounded-md bg-zinc-900/90 border border-zinc-700 text-white hover:bg-zinc-800"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                aria-label="Próxima foto"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImgIdx((prev) =>
                    prev === product.imageUrls.length - 1 ? 0 : prev + 1,
                  );
                }}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-2.5 rounded-md bg-zinc-900/90 border border-zinc-700 text-white hover:bg-zinc-800"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[90vh] flex flex-col items-center gap-3"
          >
            <img
              src={activeImg}
              alt={product.name}
              className="max-w-full max-h-[82vh] object-contain rounded-lg"
              referrerPolicy="no-referrer"
            />
            <div className="text-xs text-zinc-300 text-center">
              <span className="font-mono text-zinc-400">
                Foto {activeImgIdx + 1} de {product.imageUrls.length}
              </span>
              {product.imageMetadata?.[activeImgIdx]?.componentTag && (
                <span> · {product.imageMetadata[activeImgIdx].componentTag}</span>
              )}
            </div>
          </div>
        </div>
      )}

      <QuoteModal
        open={quoteOpen}
        onClose={() => setQuoteOpen(false)}
        product={product}
      />
    </div>
  );
}
