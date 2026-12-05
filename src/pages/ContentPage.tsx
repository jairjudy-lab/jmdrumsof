import { useMemo, useState } from 'react';
import { ExternalLink, PlayCircle } from 'lucide-react';
import { ResilientImage } from '@/src/components/ResilientImage';
import { CONTENT_CATEGORIES } from '@/src/config/store';
import { useCatalog } from '@/src/hooks/useCatalog';
import type { ContentCategory } from '@/src/types/domain';

function toSafeEmbedUrl(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:') return null;
    if (u.hostname.includes('youtube.com') && u.searchParams.get('v')) {
      return `https://www.youtube.com/embed/${u.searchParams.get('v')}`;
    }
    if (u.hostname === 'youtu.be') {
      return `https://www.youtube.com/embed/${u.pathname.replace('/', '')}`;
    }
    if (u.hostname.includes('vimeo.com')) {
      const id = u.pathname.split('/').filter(Boolean).pop();
      return id ? `https://player.vimeo.com/video/${id}` : null;
    }
    return null;
  } catch {
    return null;
  }
}

export function ContentPage() {
  const { data, loading } = useCatalog();
  const [selectedCat, setSelectedCat] = useState<'Todas' | ContentCategory>('Todas');

  const posts = useMemo(() => {
    const list = data?.posts ?? [];
    if (selectedCat === 'Todas') return list;
    return list.filter((p) => p.category === selectedCat);
  }, [data?.posts, selectedCat]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="border-b border-zinc-800 pb-6 space-y-3">
        <p className="text-xs font-medium uppercase tracking-wider text-red-400">
          Conteúdo Audiovisual &amp; Técnico
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight">
          Vídeos, Demonstrações e Dicas
        </h1>
        <p className="text-sm text-zinc-400 max-w-2xl">
          Material autorizado e cadastrado diretamente pela equipe JM Drums ABC sobre sonoridade, pratos, manutenção e instrumentos vintage.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCat('Todas')}
          className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            selectedCat === 'Todas'
              ? 'bg-red-600 text-white'
              : 'bg-[#141418] border border-zinc-800 text-zinc-300 hover:text-white'
          }`}
        >
          Todas
        </button>
        {CONTENT_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCat(cat)}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              selectedCat === cat
                ? 'bg-red-600 text-white'
                : 'bg-[#141418] border border-zinc-800 text-zinc-300 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="h-80 rounded-xl bg-[#141418] border border-zinc-800 animate-pulse" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="p-10 rounded-xl border border-zinc-800 bg-[#141418] text-center text-sm text-zinc-400">
          Nenhuma publicação encontrada nesta categoria no momento.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {posts.map((post) => {
            const embedUrl = toSafeEmbedUrl(post.videoUrl);
            return (
              <article
                key={post.id}
                className="rounded-xl border border-zinc-800 bg-[#141418] overflow-hidden flex flex-col"
              >
                <div className="aspect-video bg-zinc-950 relative">
                  {embedUrl ? (
                    <iframe
                      src={embedUrl}
                      title={post.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  ) : (
                    <ResilientImage
                      src={post.thumbnailUrl}
                      alt={post.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                      <span className="text-red-400 font-medium">{post.category}</span>
                      {post.isDemo && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-400">Conteúdo ilustrativo de demonstração</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-2xl font-bold text-white leading-snug">
                      {post.title}
                    </h2>
                    <p className="text-sm text-zinc-300 leading-relaxed">{post.summary}</p>
                    {post.body && (
                      <p className="text-xs text-zinc-400 leading-relaxed pt-1">{post.body}</p>
                    )}
                  </div>

                  {post.videoUrl && post.videoUrl.startsWith('https://') && !embedUrl && (
                    <a
                      href={post.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-semibold text-red-400 hover:text-red-300 pt-2"
                    >
                      <PlayCircle className="w-4 h-4" />
                      Assistir vídeo autorizado
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
