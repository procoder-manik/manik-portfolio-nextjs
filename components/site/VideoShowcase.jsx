'use client';
import { useRef, useState } from 'react';
import { Play } from 'lucide-react';

/* A video section shown in a browser window with a slow light running round its border.
   File videos show their cover and a play button, and start with sound on click. Links (YouTube, Vimeo, Loom) load on click too. */
export default function VideoShowcase({ src, type, poster, title, label = 'manikhossain.in/intro', duration }) {
  const [on, setOn] = useState(false);
  const ref = useRef(null);
  const start = () => { setOn(true); if (type !== 'iframe') setTimeout(() => { const v = ref.current; v?.play?.().catch(() => { if (v) { v.muted = true; v.play().catch(() => {}); } }); }, 30); };
  return (
    <div className="vshow relative mx-auto max-w-5xl">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -inset-y-6 -z-10 sm:-inset-x-10 sm:-inset-y-8 rounded-[48px] bg-[radial-gradient(60%_60%_at_50%_45%,rgb(var(--signal)/.22),transparent_70%)] blur-2xl" />
      <div className="vframe">
        <div className="overflow-hidden rounded-[22px] bg-surface">
          <div className="flex items-center gap-2 border-b border-line/70 bg-raised/60 px-4 py-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" /><span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" /><span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
            <span className="mx-auto truncate rounded-full border border-line/70 bg-surface px-4 py-1 font-mono text-[11px] text-muted sm:min-w-[260px] sm:text-center">{label}</span>
            <span className="w-[42px]" aria-hidden />
          </div>
          <div className="relative aspect-video bg-black">
            {type === 'iframe'
              ? (on && <iframe src={`${src}${src.includes('?') ? '&' : '?'}autoplay=1`} title={title || 'Video'} className="absolute inset-0 h-full w-full" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />)
              : <video ref={ref} src={src} poster={poster || undefined} controls={on} playsInline preload={poster ? 'none' : 'metadata'} className="absolute inset-0 h-full w-full object-contain" />}
            {!on && (
              <button type="button" onClick={start} aria-label={`Play ${title || 'video'}`} className="group absolute inset-0 grid place-items-center">
                {poster && type === 'iframe' && (/* eslint-disable-next-line @next/next/no-img-element */<img src={poster} alt="" className="absolute inset-0 h-full w-full object-cover" />)}
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent transition duration-500 group-hover:from-black/30" />
                <span className="absolute bottom-4 left-4 flex items-center gap-3 rounded-full bg-white/95 py-1.5 pl-1.5 pr-5 text-left shadow-[0_18px_40px_-18px_rgba(0,0,0,.6)] ring-1 ring-black/5 backdrop-blur transition duration-500 group-hover:-translate-y-0.5 group-hover:shadow-[0_24px_50px_-18px_rgb(var(--signal)/.7)] sm:bottom-6 sm:left-6">
                  <span className="relative grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-[rgb(var(--signal))] to-[rgb(var(--signal-2))] text-white sm:h-12 sm:w-12">
                    <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-[rgb(var(--signal))]/30 [animation-duration:2.4s]" />
                    <Play size={18} className="relative ml-0.5 fill-current" />
                  </span>
                  <span className="leading-tight"><span className="block text-sm font-semibold sm:text-base" style={{ color: '#0b1220' }}>Watch the intro</span><span className="block text-xs" style={{ color: '#475569' }}>{duration ? `${duration} · ` : ''}Sound on</span></span>
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
