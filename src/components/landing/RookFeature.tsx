import { useEffect, useRef, useState } from "react";
import { Volume2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { display } from "./styles";

const ROOK_AD_ID = "bf61a3c3-8649-439e-b644-2a004bc714fd";

/** The Rook ad, centered, with sound on demand (browsers only autoplay muted). */
export function RookFeature() {
  const [url, setUrl] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await supabase
          .from("assets")
          .select("path,created_at")
          .eq("ad_id", ROOK_AD_ID)
          .eq("kind", "take")
          .eq("status", "ready")
          .order("created_at", { ascending: false })
          .limit(1);
        const path = data?.[0]?.path;
        if (!path) return;
        const { data: s } = await supabase.storage.from("media").createSignedUrl(path, 3600);
        if (!cancelled && s?.signedUrl) setUrl(s.signedUrl);
      } catch {
        /* section stays on the poster */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function playWithSound() {
    const v = ref.current;
    if (!v) return;
    v.muted = false;
    v.currentTime = 0;
    v.play().catch(() => {});
    setStarted(true);
  }

  return (
    <section id="rook" className="px-5 py-[120px]">
      <div className="mx-auto max-w-[960px] text-center">
        <h2 className="text-[44px] uppercase leading-[0.95] text-foreground sm:text-[64px]" style={display}>
          Rook builds on Supabase.
        </h2>
        <p className="mx-auto mt-4 max-w-[52ch] text-[17px] leading-[1.55] text-muted-foreground">
          Reluctantly. One brief, one character sheet, a voice from ElevenLabs and twelve seconds of Kling 4.0, made here
          during Builder Day. Turn your sound on.
        </p>

        <div className="relative mt-12 overflow-hidden rounded-xl border border-border bg-black">
          <video
            ref={ref}
            src={url ?? undefined}
            poster="/showcase/rook-poster.webp"
            controls={started}
            playsInline
            preload="metadata"
            className="aspect-video w-full object-cover"
          />
          {!started && (
            <button
              type="button"
              onClick={playWithSound}
              disabled={!url}
              className="absolute inset-0 grid place-items-center bg-black/35 transition-colors hover:bg-black/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait"
              aria-label="Play the Rook ad with sound"
            >
              <span className="inline-flex h-14 items-center gap-3 rounded-full bg-primary px-7 text-[17px] font-semibold text-primary-foreground">
                <Volume2 className="h-5 w-5" /> Play with sound
              </span>
            </button>
          )}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">Rook is an original character. Voice: ElevenLabs. Video: Kling 4.0.</p>
      </div>
    </section>
  );
}
