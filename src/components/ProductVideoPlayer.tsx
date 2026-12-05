import { useEffect, useRef, useState } from 'react';
import { Maximize2, Play, Volume2, VolumeX } from 'lucide-react';
import type { GalleryMediaItem } from '@/src/utils/productMedia';

type VideoMediaItem = Extract<GalleryMediaItem, { type: 'video' }>;

interface ProductVideoPlayerProps {
  video: VideoMediaItem;
  fallbackPoster?: string;
  pausedByModal?: boolean;
}

export function ProductVideoPlayer({
  video,
  fallbackPoster,
  pausedByModal = false,
}: ProductVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isInViewport, setIsInViewport] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(video.mutedByDefault);

  useEffect(() => {
    setIsMuted(video.mutedByDefault);
  }, [video.url, video.mutedByDefault]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsInViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        setIsInViewport(Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.25));
      },
      { threshold: [0, 0.25, 0.5] },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        videoEl.pause();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      videoEl.pause();
    };
  }, [video.url]);

  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    if (pausedByModal || !isInViewport) {
      videoEl.pause();
      return;
    }

    if (video.autoplayWhenVisible) {
      videoEl.muted = video.mutedByDefault;
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Alguns navegadores restritivos podem exigir interação manual
        });
      }
    }
  }, [
    video.url,
    video.autoplayWhenVisible,
    video.mutedByDefault,
    isInViewport,
    pausedByModal,
  ]);

  const handleToggleFullscreen = () => {
    const videoEl = videoRef.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    if (!videoEl) return;

    if (document.fullscreenElement) {
      void document.exitFullscreen?.();
      return;
    }

    if (videoEl.requestFullscreen) {
      void videoEl.requestFullscreen().catch(() => {});
    } else if (videoEl.webkitEnterFullscreen) {
      videoEl.webkitEnterFullscreen();
    }
  };

  const handleToggleMute = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    const nextMuted = !videoEl.muted;
    videoEl.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full bg-black flex flex-col justify-center overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-zinc-950/95 border-b border-zinc-800/90">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-red-600/20 border border-red-500/40 shrink-0">
            <Play className="w-3 h-3 text-red-400 fill-red-400 ml-0.5" />
          </span>
          <span className="text-xs sm:text-sm font-semibold text-white truncate">
            {video.title}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={isMuted ? 'Ativar áudio do vídeo' : 'Silenciar vídeo'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] font-medium text-zinc-200 hover:text-white hover:border-zinc-600 transition-colors"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{isMuted ? 'Som desativado' : 'Com áudio'}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label="Tela cheia"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-700 text-[11px] font-medium text-zinc-200 hover:text-white hover:border-zinc-600 transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Tela cheia</span>
          </button>
        </div>
      </div>

      <div className="relative w-full bg-black flex items-center justify-center">
        <video
          ref={videoRef}
          key={video.url}
          src={video.url}
          poster={video.posterUrl || fallbackPoster}
          controls
          playsInline
          loop={video.loop}
          muted={video.mutedByDefault}
          preload="metadata"
          controlsList="nodownload"
          aria-label={video.title}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onVolumeChange={(e) => setIsMuted(e.currentTarget.muted)}
          className="w-full h-auto max-h-[540px] object-contain block mx-auto bg-black"
        />
        {!isPlaying && (
          <span className="sr-only">Vídeo pausado: {video.title}</span>
        )}
      </div>
    </div>
  );
}
