import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type FeaturedAd = {
  id: string;
  title: string | null;
  caption: string | null;
  videoUrl: string | null;
};

type AssetRow = {
  id: string;
  kind: string;
  path: string | null;
  status: string;
  created_at: string;
};

type AdRow = {
  id: string;
  title: string | null;
  caption: string | null;
  assets: AssetRow[] | null;
};

/** Newest public ad + a signed URL for its newest ready take. Never throws. */
export function useFeaturedAd() {
  const [ad, setAd] = useState<FeaturedAd | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("ads")
          .select("id,title,caption,assets(id,kind,path,status,created_at)")
          .eq("is_public", true)
          .order("created_at", { ascending: false })
          .limit(20);
        if (error || !data || data.length === 0) return;
        // Newest public ad that already has a ready take, so sharing an ad
        // before its video finishes never blanks the hero.
        const pick = (r: AdRow) =>
          (r.assets ?? [])
            .filter((a) => a.kind === "take" && a.status === "ready" && a.path)
            .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
        const rows = data as unknown as AdRow[];
        const row = rows.find((r) => pick(r)) ?? rows[0];
        const take = pick(row);
        let videoUrl: string | null = null;
        if (take?.path) {
          const { data: signed } = await supabase.storage
            .from("media")
            .createSignedUrl(take.path, 3600);
          videoUrl = signed?.signedUrl ?? null;
        }
        if (!cancelled) {
          setAd({ id: row.id, title: row.title, caption: row.caption, videoUrl });
        }
      } catch {
        // fall back to the aura alone
      } finally {
        if (!cancelled) setLoaded(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { ad, loaded };
}
