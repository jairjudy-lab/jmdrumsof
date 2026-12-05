import type { Product, ProductVideo } from '@/src/types/domain';

export type GalleryMediaItem =
  | {
      key: string;
      type: 'image';
      url: string;
      title: string;
      componentTag?: string;
      visualNotes?: string;
      imageIndex: number;
    }
  | {
      key: string;
      type: 'video';
      url: string;
      title: string;
      posterUrl?: string;
      mimeType: string;
      autoplayWhenVisible: boolean;
      mutedByDefault: boolean;
      loop: boolean;
      notes?: string;
      videoIndex: number;
    };

export function normalizeProductVideos(videos?: ProductVideo[]): ProductVideo[] {
  if (!Array.isArray(videos) || videos.length === 0) return [];
  return videos
    .filter((v) => Boolean(v && typeof v.url === 'string' && v.url.trim()))
    .map((v, idx) => ({
      id: v.id || `video-${idx + 1}`,
      url: v.url.trim(),
      title: v.title?.trim() || 'Conheça este instrumento em detalhes',
      posterUrl: v.posterUrl?.trim() || undefined,
      mimeType: v.mimeType?.trim() || 'video/mp4',
      sortOrder: typeof v.sortOrder === 'number' ? v.sortOrder : idx,
      positionInGallery:
        typeof v.positionInGallery === 'number' && v.positionInGallery >= 1
          ? Math.floor(v.positionInGallery)
          : undefined,
      autoplayWhenVisible: v.autoplayWhenVisible !== false,
      mutedByDefault: v.mutedByDefault !== false,
      loop: v.loop !== false,
      notes: v.notes?.trim() || undefined,
    }))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

/**
 * Constrói a galeria unificada de mídias do produto.
 * - Mantém sempre a fotografia principal como capa (índice 0).
 * - Insere vídeos opcionais na posição configurada (padrão: índice 1 — segundo item).
 * - Produtos sem vídeos retornam exatamente suas fotografias sem espaços vazios.
 */
export function buildProductMediaGallery(
  product: Pick<Product, 'name' | 'imageUrls' | 'imageMetadata' | 'videos'>,
): GalleryMediaItem[] {
  const imageItems: Extract<GalleryMediaItem, { type: 'image' }>[] = (product.imageUrls || [])
    .filter((url) => typeof url === 'string' && url.trim().length > 0)
    .map((url, idx) => {
      const meta = product.imageMetadata?.[idx];
      return {
        key: `image-${idx}-${url}`,
        type: 'image',
        url,
        title: meta?.componentTag || `${product.name} — Foto ${idx + 1}`,
        componentTag: meta?.componentTag,
        visualNotes: meta?.visualNotes,
        imageIndex: idx,
      };
    });

  const normalizedVideos = normalizeProductVideos(product.videos);
  if (normalizedVideos.length === 0) {
    return imageItems;
  }

  const fallbackPoster = imageItems[0]?.url;
  const gallery: GalleryMediaItem[] = [...imageItems];

  normalizedVideos.forEach((video, videoIdx) => {
    const videoItem: Extract<GalleryMediaItem, { type: 'video' }> = {
      key: `video-${video.id || videoIdx}-${video.url}`,
      type: 'video',
      url: video.url,
      title: video.title,
      posterUrl: video.posterUrl || fallbackPoster,
      mimeType: video.mimeType || 'video/mp4',
      autoplayWhenVisible: video.autoplayWhenVisible !== false,
      mutedByDefault: video.mutedByDefault !== false,
      loop: video.loop !== false,
      notes: video.notes,
      videoIndex: videoIdx,
    };

    const desiredPos =
      typeof video.positionInGallery === 'number'
        ? video.positionInGallery
        : 1 + videoIdx;

    // Nunca desloca a fotografia principal da capa (índice 0) quando houver fotos
    const minIndex = imageItems.length > 0 ? 1 : 0;
    const insertAt = Math.max(minIndex, Math.min(desiredPos, gallery.length));
    gallery.splice(insertAt, 0, videoItem);
  });

  return gallery;
}
