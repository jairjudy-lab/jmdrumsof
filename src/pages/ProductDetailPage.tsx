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
  Play,
  Share2,
  X,
} from 'lucide-react';
import { ProductCard } from '@/src/components/ProductCard';
import { ProductTechnicalSheet } from '@/src/components/ProductTechnicalSheet';
import { ProductVideoPlayer } from '@/src/components/ProductVideoPlayer';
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
import type { Favorite, Product, PurchaseConfigurationType } from '@/src/types/domain';
import {
  formatCurrencyBRL,
  isProductShellPackCompatible,
  resolveProductConfigurationPricing,
} from '@/src/utils/pricing';
import { buildProductMediaGallery } from '@/src/utils/productMedia';
import { buildWhatsAppUrl } from '@/src/utils/whatsapp';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data } = useCatalog();
  const { firebaseUser } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [selectedConfig, setSelectedConfig] = useState<PurchaseConfigurationType>('complete');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setSelectedConfig('complete');
    setZoomOpen(false);
    fetchProductById(id)
      .then((found) => {
        setProduct(found);
        setActiveMediaIdx(0);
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
  const galleryItems = buildProductMediaGallery(product);
  const activeMedia = galleryItems[activeMediaIdx] || galleryItems[0];
  const activeImgIdx =
    activeMedia?.type === 'image' ? activeMedia.imageIndex : 0;
  const activeImg =
    activeMedia?.type === 'image'
      ? activeMedia.url
      : product.imageUrls[0];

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

  const isKitCompatible = isProductShellPackCompatible(product);
  const activeConfig: PurchaseConfigurationType =
    isKitCompatible && selectedConfig === 'shell_pack' ? 'shell_pack' : 'complete';
  const completePricing = resolveProductConfigurationPricing(product, 'complete');
  const shellPackPricing = resolveProductConfigurationPricing(product, 'shell_pack');
  const activePricing = activeConfig === 'shell_pack' ? shellPackPricing : completePricing;

  const customWhatsAppMessage =
    activeConfig === 'shell_pack'
      ? product.whatsappShellPackMessage
      : product.whatsappCompleteMessage;

  const productUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `https://jmdrumsof.vercel.app/produto/${product.id}`;

  const whatsappHref = buildWhatsAppUrl({
    context: activePricing.hasPrice && product.available ? 'product_interest' : 'availability_check',
    productName: product.name,
    brand: product.brandName,
    model: product.model,
    condition: product.condition,
    configurationLabel: isKitCompatible
      ? activeConfig === 'shell_pack'
        ? 'Shell Pack (somente os tambores)'
        : 'Bateria completa'
      : undefined,
    formattedPrice:
      activePricing.hasPrice && activePricing.cashPrice !== null
        ? formatCurrencyBRL(activePricing.cashPrice)
        : 'Sob consulta',
    directMessage: customWhatsAppMessage,
    productUrl,
    isProvisionalPrice: activeConfig === 'complete' ? activePricing.isProvisionalPrice : false,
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
          {activeMedia?.type === 'video' ? (
            <div className="rounded-xl overflow-hidden border border-zinc-800 bg-black">
              <ProductVideoPlayer
                video={activeMedia}
                fallbackPoster={product.imageUrls[0]}
                pausedByModal={zoomOpen}
              />
            </div>
          ) : (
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
          )}

          {activeMedia?.type === 'video' ? (
            activeMedia.notes && (
              <p className="text-xs text-zinc-400 px-1">{activeMedia.notes}</p>
            )
          ) : (
            product.imageMetadata?.[activeImgIdx]?.visualNotes && (
              <p className="text-xs text-zinc-400 px-1">
                {product.imageMetadata[activeImgIdx].visualNotes}
              </p>
            )
          )}

          {galleryItems.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
              {galleryItems.map((item, idx) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveMediaIdx(idx)}
                  title={item.title}
                  aria-label={item.title}
                  className={`relative aspect-[4/3] rounded-md overflow-hidden border transition-colors ${
                    activeMediaIdx === idx
                      ? 'border-red-600'
                      : 'border-zinc-800 opacity-75 hover:opacity-100'
                  }`}
                >
                  <ResilientImage
                    src={item.type === 'video' ? item.posterUrl || product.imageUrls[0] : item.url}
                    alt={`${product.name} - ${item.title}`}
                    className={`w-full h-full object-cover ${
                      item.url.includes('Screenshot_') ? 'object-[50%_45%]' : ''
                    }`}
                  />
                  {item.type === 'video' && (
                    <>
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 bg-black/25 flex items-center justify-center"
                      >
                        <span className="w-8 h-8 rounded-full bg-zinc-950/85 border border-white/30 flex items-center justify-center shadow-lg">
                          <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
                        </span>
                      </span>
                      <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-zinc-950/90 border border-zinc-700/80 text-[10px] font-semibold uppercase tracking-wide text-white">
                        Vídeo
                      </span>
                    </>
                  )}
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

          {/* Commercial Pricing & Configuration Module */}
          <div className="py-5 border-y border-zinc-800 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
                {isKitCompatible
                  ? activeConfig === 'shell_pack'
                    ? 'SHELL PACK — SOMENTE OS TAMBORES'
                    : 'BATERIA COMPLETA'
                  : 'CONDIÇÃO COMERCIAL'}
              </span>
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

            <div className="tabular-nums space-y-2">
              {activePricing.hasPrice && activePricing.cashPrice !== null ? (
                <>
                  {activePricing.originalPrice && (
                    <p className="text-xs text-zinc-500 line-through font-mono">
                      De {formatCurrencyBRL(activePricing.originalPrice)}
                    </p>
                  )}
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <p className="font-mono text-3xl font-bold text-white tracking-tight">
                      {formatCurrencyBRL(activePricing.cashPrice)}
                    </p>
                    <span className="text-sm font-medium text-zinc-300">à vista</span>
                  </div>

                  <div className="space-y-1 text-xs text-zinc-300 pt-1">
                    {activePricing.threeXPlan && (
                      <p>
                        Em até {activePricing.maxNoInterestInstallments}x sem juros de{' '}
                        {!activePricing.threeXPlan.isExactEqual ? 'aproximadamente ' : ''}
                        <span className="font-semibold text-white font-mono">
                          {formatCurrencyBRL(activePricing.threeXPlan.perInstallment)}
                        </span>
                        .
                      </p>
                    )}
                    <p className="text-zinc-400">
                      Ou em até {activePricing.maxWithInterestInstallments}x com acréscimo de juros.
                    </p>
                    {activePricing.isProvisionalPrice && (
                      <p className="text-[11px] text-zinc-400 pt-1">
                        Valor padrão provisório — confirme as condições finais pelo WhatsApp antes de fechar a negociação.
                      </p>
                    )}
                  </div>

                  {activePricing.noInterestPlans.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 pt-2">
                      {activePricing.noInterestPlans.map((plan) => (
                        <div
                          key={plan.installments}
                          className="p-2.5 rounded-md border border-zinc-800 bg-zinc-950/80 text-center"
                        >
                          <p className="text-[11px] font-semibold text-zinc-400">
                            {plan.installments}x sem juros
                          </p>
                          <p className="text-xs font-bold text-white font-mono mt-0.5">
                            {formatCurrencyBRL(plan.perInstallment)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {activePricing.hasConfiguredInterestRate &&
                    activePricing.withInterestPlans.length > 0 && (
                      <div className="pt-2 space-y-1.5">
                        <p className="text-[11px] font-medium text-zinc-400">
                          Parcelamento com juros ({activePricing.withInterestPlans[0].monthlyRatePercent}% a.m.):
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {activePricing.withInterestPlans.map((plan) => (
                            <div
                              key={plan.installments}
                              className="px-2.5 py-1.5 rounded border border-zinc-800/80 bg-zinc-950/60 text-[11px] flex items-center justify-between gap-1"
                            >
                              <span className="text-zinc-400">{plan.installments}x</span>
                              <span className="font-mono text-zinc-200">
                                {formatCurrencyBRL(plan.perInstallment)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </>
              ) : (
                <div className="space-y-1">
                  <p className="text-xl font-bold text-white">Valor sob consulta</p>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {isKitCompatible && activeConfig === 'shell_pack'
                      ? 'Configuração Shell Pack (somente os tambores) disponível sob consulta de valor e condições pelo WhatsApp.'
                      : 'Consulte valor à vista e condições de parcelamento em até 3x sem juros ou em até 10x com juros pelo WhatsApp.'}
                  </p>
                </div>
              )}
            </div>

            {isKitCompatible && (
              <div className="pt-2 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                  PREFERÊNCIA DE CONFIGURAÇÃO
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedConfig('complete')}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                      activeConfig === 'complete'
                        ? 'border-red-600 bg-red-950/20 text-white'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    <span className="text-xs font-semibold">Bateria completa</span>
                    <span className="text-xs font-mono font-semibold tabular-nums">
                      {completePricing.hasPrice && completePricing.cashPrice !== null
                        ? formatCurrencyBRL(completePricing.cashPrice)
                        : 'sob consulta'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedConfig('shell_pack')}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                      activeConfig === 'shell_pack'
                        ? 'border-red-600 bg-red-950/20 text-white'
                        : 'border-zinc-800 bg-zinc-950/60 text-zinc-300 hover:border-zinc-700'
                    }`}
                  >
                    <span className="text-xs font-semibold">
                      Shell Pack — somente os tambores
                    </span>
                    <span className="text-xs font-mono font-semibold tabular-nums">
                      {shellPackPricing.hasPrice && shellPackPricing.cashPrice !== null
                        ? formatCurrencyBRL(shellPackPricing.cashPrice)
                        : 'sob consulta'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {product.paymentConditions && !activePricing.hasPrice && (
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
                ? 'Negociar pelo WhatsApp'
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
      {zoomOpen && activeMedia?.type === 'image' && activeImg && (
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
                  const prevImgIdx =
                    activeImgIdx === 0 ? product.imageUrls.length - 1 : activeImgIdx - 1;
                  const targetGalleryIdx = galleryItems.findIndex(
                    (g) => g.type === 'image' && g.imageIndex === prevImgIdx,
                  );
                  if (targetGalleryIdx >= 0) setActiveMediaIdx(targetGalleryIdx);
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
                  const nextImgIdx =
                    activeImgIdx === product.imageUrls.length - 1 ? 0 : activeImgIdx + 1;
                  const targetGalleryIdx = galleryItems.findIndex(
                    (g) => g.type === 'image' && g.imageIndex === nextImgIdx,
                  );
                  if (targetGalleryIdx >= 0) setActiveMediaIdx(targetGalleryIdx);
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
