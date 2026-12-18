import { useState } from 'react';
import { ExternalLink, Play, VideoOff } from 'lucide-react';
import { YCCE_INFO } from '@/config/ycce';

export function VideoEmbed({
  videoId = YCCE_INFO.campusVideoId,
  externalUrl = YCCE_INFO.campusVideoUrl,
  title = 'YCCE Nagpur Campus Video',
}: {
  videoId?: string;
  externalUrl?: string;
  title?: string;
}) {
  const [activated, setActivated] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-900 shadow-glass-lg">
      <div className="relative aspect-video w-full">
        {failed ? (
          <div className="flex h-full flex-col items-center justify-center bg-gradient-to-br from-ycce-navy to-slate-900 p-6 text-center text-white">
            <VideoOff className="h-10 w-10 text-sky-300" />
            <p className="mt-3 font-display text-lg font-bold">Campus Video Unavailable Embedded</p>
            <p className="mt-1 max-w-md text-xs text-slate-300">
              Your browser or network blocked the embedded YouTube player. Open the campus video directly on YouTube.
            </p>
            <a
              href={externalUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-ycce-navy transition hover:bg-sky-50"
            >
              Watch on YouTube <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        ) : !activated ? (
          <button
            type="button"
            onClick={() => setActivated(true)}
            className="group relative flex h-full w-full items-center justify-center bg-gradient-to-br from-ycce-navy via-ycce-blue to-sky-700 text-white"
            aria-label={`Play ${title}`}
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.18),transparent_55%)]" />
            <div className="relative flex flex-col items-center px-6 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white/95 text-ycce-navy shadow-xl transition duration-300 group-hover:scale-110">
                <Play className="ml-1 h-8 w-8 fill-current" />
              </div>
              <p className="mt-5 font-display text-xl font-bold sm:text-2xl">{title}</p>
              <p className="mt-1 text-xs text-sky-100">
                Click to load responsive YouTube player • Wanadongri, Nagpur
              </p>
            </div>
          </button>
        ) : (
          <iframe
            className="h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-4 py-3 text-xs text-slate-600">
        <span className="font-medium text-ycce-navy">{title}</span>
        <div className="flex items-center gap-3">
          {activated && !failed && (
            <button
              type="button"
              onClick={() => setFailed(true)}
              className="text-slate-500 underline hover:text-ycce-royal"
            >
              Playback issue?
            </button>
          )}
          <a
            href={externalUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-ycce-royal hover:underline"
          >
            Open on YouTube <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
