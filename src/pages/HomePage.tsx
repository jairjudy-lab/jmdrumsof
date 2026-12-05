import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import {
  ArrowRight,
  Compass,
  PlayCircle,
  Search,
  Wrench,
} from 'lucide-react';
import { ProductCard } from '@/src/components/ProductCard';
import { ResilientImage } from '@/src/components/ResilientImage';
import { STORE_INFO } from '@/src/config/store';
import { useCatalog } from '@/src/hooks/useCatalog';
import { GENERATED_ASSETS } from '@/src/services/seedData';

const DrumStage3D = lazy(() =>
  import('@/src/components/DrumStage3D').then((m) => ({ default: m.DrumStage3D })),
);

export function HomePage() {
  const { data, loading } = useCatalog();
  const [searchQuery, setSearchQuery] = useState('');
  const [show3D, setShow3D] = useState(true);
  const navigate = useNavigate();
  const heroRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!heroRef.current) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-animate', {
        y: 18,
        opacity: 0,
        duration: 0.65,
        stagger: 0.08,
        ease: 'power3.out',
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/catalogo?q=${encodeURIComponent(q)}` : '/catalogo');
  };

  const products = data?.products ?? [];
  const categories = data?.categories ?? [];
  const posts = data?.posts ?? [];
  const heroBanner = data?.banners?.[0];

  const featuredProducts = products.filter((p) => p.featured).slice(0, 3);
  const usedProducts = products.filter((p) => p.condition === 'Seminovo').slice(0, 3);
  const vintageProducts = products
    .filter((p) => p.condition === 'Vintage' || p.isRareOrVintage)
    .slice(0, 3);
  const partsAndAccessories = products
    .filter((p) =>
      ['Caixas', 'Pratos', 'Peles', 'Ferragens', 'Pedais', 'Peças de reposição', 'Acessórios'].includes(
        p.categoryName,
      ),
    )
    .slice(0, 3);

  const newsPosts = posts.filter((p) => p.category === 'Novidades' || p.featured).slice(0, 3);

  return (
    <div className="space-y-20 pb-20">
      {/* Search Strip + Cinematic Hero Banner */}
      <section ref={heroRef} className="relative border-b border-zinc-800/80">
        <div className="bg-[#0E0E12] border-b border-zinc-800/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <p className="text-xs text-zinc-400">
              {STORE_INFO.shortAddress} · Atendimento {STORE_INFO.phone}
            </p>
            <form onSubmit={handleSearch} className="relative w-full sm:w-96">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar baterias, caixas, pratos ou peças..."
                className="w-full pl-9 pr-20 py-2 rounded-md bg-zinc-950 border border-zinc-800 text-sm text-white placeholder:text-zinc-500 focus:border-red-500 outline-none"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-100"
              >
                Buscar
              </button>
            </form>
          </div>
        </div>

        <div className="relative min-h-[520px] lg:min-h-[600px] flex items-end">
          <ResilientImage
            src={heroBanner?.imageUrl || GENERATED_ASSETS.heroShowroom}
            alt="Showroom JM Drums ABC"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090B] via-[#09090B]/70 to-black/30" />

          <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
            <div className="max-w-2xl space-y-5">
              <p className="hero-animate text-xs font-medium tracking-wider uppercase text-zinc-300">
                JM Drums ABC · São Caetano do Sul, SP
              </p>
              <h1 className="hero-animate font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.03] [text-wrap:balance]">
                {heroBanner?.title || 'Showroom especializado em baterias acústicas no ABC'}
              </h1>
              <p className="hero-animate text-base sm:text-lg text-zinc-300 leading-relaxed max-w-xl">
                {heroBanner?.subtitle ||
                  'Instrumentos novos, seminovos revisados, raridades vintage, peças originais e oficina própria de luthieria.'}
              </p>
              <div className="hero-animate flex flex-wrap items-center gap-4 pt-2">
                <Link
                  to={heroBanner?.ctaRoute || '/catalogo'}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-colors"
                >
                  {heroBanner?.ctaLabel || 'Conhecer o Catálogo'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/oficina"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-md border border-zinc-700 bg-zinc-950/75 hover:bg-zinc-900 text-zinc-100 text-sm font-medium transition-colors"
                >
                  <Wrench className="w-4 h-4 text-red-500" />
                  Oficina e Manutenção
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold text-white tracking-tight">
              Categorias do Showroom
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              Navegue diretamente pelo tipo de instrumento, ferragem ou componente.
            </p>
          </div>
          <Link
            to="/catalogo"
            className="text-sm font-medium text-red-400 hover:text-red-300 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            Ver catálogo completo <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/catalogo?categoria=${encodeURIComponent(cat.name)}`}
              className="p-4 rounded-lg border border-zinc-800/90 bg-[#141418] hover:border-red-600/70 hover:bg-zinc-900 transition-colors flex flex-col justify-between gap-2 min-h-[82px]"
            >
              <span className="text-sm font-semibold text-zinc-100 leading-snug">
                {cat.name}
              </span>
              <span className="text-xs text-zinc-500 inline-flex items-center gap-1">
                Explorar <ArrowRight className="w-3 h-3" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Drums + Interactive 3D Stage */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold text-white tracking-tight">
              Baterias em Destaque
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              {data?.usingDemoFallback
                ? 'Itens ilustrativos de demonstração exibidos enquanto o catálogo real é cadastrado.'
                : 'Seleção em evidência no showroom da JM Drums ABC.'}
            </p>
          </div>
          <Link
            to="/catalogo"
            className="text-sm font-medium text-zinc-300 hover:text-white inline-flex items-center gap-1.5"
          >
            Todos os instrumentos <ArrowRight className="w-4 h-4" />
          </Link>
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
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(featuredProducts.length > 0 ? featuredProducts : products.slice(0, 3)).map(
              (product) => (
                <ProductCard key={product.id} product={product} />
              ),
            )}
          </div>
        )}

        {/* 3D Interactive Drum Stage with mobile toggle */}
        <div className="pt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-bold text-white">
                Showroom Tridimensional 360°
              </h3>
              <p className="text-xs text-zinc-400">
                Inspecione acabamento metálico, aros, canecas e posicionamento em tempo real.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShow3D((v) => !v)}
              className="px-3.5 py-2 rounded-md border border-zinc-800 bg-[#141418] hover:bg-zinc-900 text-xs font-medium text-zinc-200"
            >
              {show3D ? 'Usar visualização fotográfica leve' : 'Ativar modelo 3D interativo'}
            </button>
          </div>

          {show3D ? (
            <Suspense
              fallback={
                <div className="w-full h-[380px] sm:h-[480px] rounded-xl border border-zinc-800 bg-[#141418] flex items-center justify-center text-sm text-zinc-400">
                  Carregando palco 3D interativo...
                </div>
              }
            >
              <DrumStage3D fallbackImage={GENERATED_ASSETS.drumkitPro} />
            </Suspense>
          ) : (
            <div className="relative w-full h-[360px] rounded-xl overflow-hidden border border-zinc-800">
              <ResilientImage
                src={GENERATED_ASSETS.drumkitPro}
                alt="Visualização leve do kit acústico"
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>
      </section>

      {/* Seminovos & Vintage */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="space-y-5">
            <div className="flex items-end justify-between gap-4 border-b border-zinc-800 pb-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Instrumentos Seminovos
                </h2>
                <p className="text-xs text-zinc-400">
                  Revisados na oficina com histórico transparente de conservação.
                </p>
              </div>
              <Link to="/vintage?tipo=Seminovo" className="text-xs font-medium text-red-400 hover:text-red-300">
                Ver seminovos
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {usedProducts.slice(0, 2).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>

          <div className="space-y-5">
            <div className="flex items-end justify-between gap-4 border-b border-zinc-800 pb-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Instrumentos Vintage &amp; Raridades
                </h2>
                <p className="text-xs text-zinc-400">
                  Peças históricas com procedência e ano informados quando conhecidos.
                </p>
              </div>
              <Link to="/vintage?tipo=Vintage" className="text-xs font-medium text-red-400 hover:text-red-300">
                Ver vintage
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {vintageProducts.slice(0, 2).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Parts & Accessories + Explorer CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold text-white tracking-tight">
              Peças, Ferragens e Acessórios
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              Caixas, pratos, peles, pedais, canecas, aros e reposição técnica.
            </p>
          </div>
          <Link
            to="/pecas"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-zinc-700 hover:border-red-500 text-xs font-semibold text-white transition-colors"
          >
            <Compass className="w-4 h-4 text-red-500" />
            Abrir Explorador de Peças
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {partsAndAccessories.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Workshop (Oficina JM Drums) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch rounded-xl overflow-hidden border border-zinc-800 bg-[#141418]">
          <div className="lg:col-span-6 relative min-h-[280px]">
            <ResilientImage
              src={GENERATED_ASSETS.workshopLuthier}
              alt="Oficina especializada JM Drums"
              className="w-full h-full lg:h-full object-cover"
            />
          </div>
          <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center space-y-5">
            <p className="text-xs font-medium uppercase tracking-wider text-red-400">
              Oficina JM Drums · Manutenção e Restauração
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight [text-wrap:balance]">
              Revisão completa, troca de peles, bordas e recuperação de ferragens
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Envie fotos do seu instrumento, descreva o serviço desejado, receba um número de protocolo e acompanhe todas as etapas da manutenção pela plataforma.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/oficina"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-red-600 hover:bg-red-500 text-white text-sm font-semibold transition-colors"
              >
                Abrir Ordem de Serviço
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/conta"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-zinc-700 hover:bg-zinc-900 text-zinc-200 text-sm font-medium transition-colors"
              >
                Acompanhar Protocolo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Videos, Demos & News */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold text-white tracking-tight">
              Vídeos, Demonstrações e Novidades
            </h2>
            <p className="text-sm text-zinc-400 mt-1">
              Comparativos de sonoridade, apresentações de kits, dicas técnicas e acervo vintage.
            </p>
          </div>
          <Link
            to="/conteudo"
            className="text-sm font-medium text-red-400 hover:text-red-300 inline-flex items-center gap-1.5"
          >
            Ver todo o conteúdo <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {newsPosts.map((post) => (
            <Link
              key={post.id}
              to="/conteudo"
              className="group rounded-lg border border-zinc-800 bg-[#141418] overflow-hidden flex flex-col hover:border-zinc-700 transition-colors"
            >
              <div className="relative aspect-[16/10] bg-zinc-950 overflow-hidden">
                <ResilientImage
                  src={post.thumbnailUrl}
                  alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                />
                {post.videoUrl && (
                  <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                    <PlayCircle className="w-10 h-10 text-white/90" />
                  </div>
                )}
              </div>
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5">
                  <div className="text-xs text-zinc-400 flex items-center gap-1.5">
                    <span>{post.category}</span>
                    {post.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-400">Demonstração</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-zinc-100 group-hover:text-white line-clamp-2">
                    {post.title}
                  </h3>
                  <p className="text-xs text-zinc-400 line-clamp-2">{post.summary}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
