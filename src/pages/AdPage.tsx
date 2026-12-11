import { useCallback, useEffect, useRef, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { ExternalLink, Film, ImageUp, Loader2, Sparkles, Upload, Wand2 } from "lucide-react"
import { toast } from "sonner"
import { functionError, signedUrls, supabase, useRealtimeRefetch, useSession } from "@/lib/supabase"
import type { Ad, Asset, AssetKind } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { CopyButton, PromptBlock } from "@/components/app/CopyButton"
import { StatusBadge } from "@/components/app/StatusBadge"

export default function AdPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useSession()
  const [ad, setAd] = useState<Ad | null | undefined>(undefined)
  const [assets, setAssets] = useState<Asset[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [last4, setLast4] = useState<string | null | undefined>(undefined)
  const [caption, setCaption] = useState("")
  const [generating, setGenerating] = useState(false)
  const [uploading, setUploading] = useState<AssetKind | null>(null)
  const [making, setMaking] = useState<AssetKind | null>(null)
  const [imagesLeft, setImagesLeft] = useState(0)

  const load = useCallback(async () => {
    if (!id) return
    const [{ data: adRow }, { data: rows }] = await Promise.all([
      supabase.from("ads").select("*").eq("id", id).maybeSingle(),
      supabase.from("assets").select("*").eq("ad_id", id).order("created_at", { ascending: false }),
    ])
    const list = (rows ?? []) as Asset[]
    setAd((adRow as Ad | null) ?? null)
    setAssets(list)
    setUrls(await signedUrls(list.filter((a) => a.path && a.status === "ready").map((a) => a.path!)))
  }, [id])

  const [freeLeft, setFreeLeft] = useState(false)
  useEffect(() => { load() }, [load])
  useEffect(() => { if (ad) setCaption(ad.caption ?? "") }, [ad?.id, ad?.caption]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    supabase.rpc("my_keys").then(({ data }) => {
      const k = (data ?? {}) as { kling_last4?: string | null; free_video_available?: boolean; images_used?: number }
      setLast4(k.kling_last4 ?? null)
      setImagesLeft(Math.max(0, IMAGE_LIMIT - (k.images_used ?? 0)))
      setFreeLeft(!!k.free_video_available)
    })
  }, [assets.length])
  useRealtimeRefetch(load)

  const takes = assets.filter((a) => a.kind === "take")
  const sheet = assets.find((a) => a.kind === "sheet" && a.path)
  const screen = assets.find((a) => a.kind === "screen" && a.path)
  const pendingIds = takes.filter((t) => t.status === "pending").map((t) => t.id).join(",")

  // Poll Kling while any take is pending.
  useEffect(() => {
    if (!pendingIds) return
    const ids = pendingIds.split(",")
    const tick = async () => {
      await Promise.all(ids.map((take_id) => supabase.functions.invoke("check-video", { body: { take_id } })))
      load()
    }
    const t = setInterval(tick, 10_000)
    return () => clearInterval(t)
  }, [pendingIds, load])

  if (ad === undefined) {
    return <div className="grid min-h-60 place-items-center text-muted-foreground"><Loader2 className="animate-spin" /></div>
  }
  if (!ad || (user && ad.user_id !== user.id)) {
    return (
      <div className="py-20 text-center">
        <h1 className="text-5xl">Ad not found</h1>
        <Link to="/library" className="mt-4 inline-block text-rec hover:underline">Back to library</Link>
      </div>
    )
  }

  const seconds = ad.prompts?.seconds ?? ad.brief?.seconds ?? 5
  const videoPrompt = ad.prompts?.video_prompt ?? ""

  async function upload(kind: AssetKind, file: File) {
    if (!user || !ad) return
    setUploading(kind)
    const ext = (file.name.split(".").pop() || (kind === "take" ? "mp4" : "png")).toLowerCase()
    const path = `${user.id}/${ad.id}/${kind}-${Date.now()}.${ext}`
    const { error: upErr } = await supabase.storage.from("media").upload(path, file, { contentType: file.type || undefined })
    if (upErr) {
      setUploading(null)
      return toast.error(upErr.message)
    }
    const { error } = await supabase.from("assets").insert({ ad_id: ad.id, kind, path, status: "ready" })
    setUploading(null)
    if (error) return toast.error(error.message)
    toast.success(kind === "take" ? "Take uploaded" : "Image uploaded")
    load()
  }

  async function makeImage(kind: "sheet" | "screen") {
    if (!ad) return
    setMaking(kind)
    toast.message(kind === "sheet" ? "Drawing your character sheet. About a minute." : "Drawing your reference. About a minute.")
    const { data, error } = await supabase.functions.invoke("make-image", { body: { ad_id: ad.id, kind } })
    setMaking(null)
    if (error) return toast.error(await functionError(error))
    if (data?.error) return toast.error(String(data.error))
    if (typeof data?.left === "number") setImagesLeft(data.left)
    toast.success(kind === "sheet" ? "Character sheet ready" : "Reference ready")
    load()
  }

  async function generate() {
    if (!ad) return
    setGenerating(true)
    const { data, error } = await supabase.functions.invoke("make-video", {
      body: { ad_id: ad.id, seconds, resolution: "720p" },
    })
    setGenerating(false)
    if (error) return toast.error(await functionError(error))
    if (data?.error) return toast.error(String(data.error))
    toast.success(data?.free ? "Your free video is rendering. This takes a few minutes." : "Kling is making your video. This takes a few minutes.")
    if (data?.free) setFreeLeft(false)
    load()
  }

  async function update(patch: Partial<Pick<Ad, "is_public" | "caption">>) {
    if (!ad) return
    setAd({ ...ad, ...patch })
    const { error } = await supabase.from("ads").update(patch).eq("id", ad.id)
    if (error) {
      toast.error(error.message)
      load()
    } else if ("caption" in patch) toast.success("Caption saved")
  }

  return (
    <div className="space-y-12">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="min-w-0">
          <Link to="/library" className="text-sm text-muted-foreground hover:text-foreground">← Library</Link>
          <h1 className="mt-3 text-6xl leading-none">{ad.title}</h1>
        </div>
        <div className="flex items-center gap-3 rounded-full border border-border bg-card px-5 py-2.5">
          <span className="text-sm">Share to community</span>
          <Switch checked={ad.is_public} onCheckedChange={(v) => update({ is_public: v })} />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <label htmlFor="caption" className="text-sm text-muted-foreground">Caption</label>
        <div className="mt-2 flex gap-3">
          <Input id="caption" className="h-11 rounded-xl bg-background px-3.5" value={caption}
            onChange={(e) => setCaption(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") update({ caption }) }} />
          <Button size="lg" variant="outline" disabled={caption === (ad.caption ?? "")} onClick={() => update({ caption })}>
            Save
          </Button>
        </div>
      </div>

      <section className="grid gap-6 md:grid-cols-2">
        <RefCard title="Character sheet" asset={sheet} url={sheet?.path ? urls[sheet.path] : undefined}
          busy={uploading === "sheet"} onFile={(f) => upload("sheet", f)}
          making={making === "sheet"} canMake={!!ad.prompts?.sheet_prompt && imagesLeft > 0 && !making}
          onMake={() => makeImage("sheet")} />
        <RefCard title="Screen reference" asset={screen} url={screen?.path ? urls[screen.path] : undefined}
          busy={uploading === "screen"} onFile={(f) => upload("screen", f)}
          making={making === "screen"} canMake={!!ad.brief?.reference?.trim() && imagesLeft > 0 && !making}
          onMake={() => makeImage("screen")} />
      </section>
      <p className="-mt-6 text-sm text-muted-foreground">
        {imagesLeft > 0
          ? `Generate with AI draws it for you from the prompts. ${imagesLeft} AI image${imagesLeft === 1 ? "" : "s"} left on us.`
          : "You've used your AI images. Upload your own: any image works."}
      </p>

      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-4xl">Takes</h2>
          <div className="flex flex-wrap items-center gap-3">
            <FilePick accept="video/mp4,video/*" onFile={(f) => upload("take", f)}>
              {(open) => (
                <Button variant="outline" onClick={open} disabled={uploading === "take"}>
                  {uploading === "take" ? <Loader2 className="animate-spin" /> : <Upload />} Upload take
                </Button>
              )}
            </FilePick>
            <CopyButton text={videoPrompt} label="Copy for Kling" />
            <a href="https://app.klingai.com/global/" target="_blank" rel="noreferrer"
              className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
              Open Kling <ExternalLink className="size-3.5" />
            </a>
            <Button onClick={generate} disabled={(!last4 && !freeLeft) || generating || !!pendingIds}>
              {generating || pendingIds ? <Loader2 className="animate-spin" /> : <Wand2 />}
              {pendingIds ? "Generating…" : !last4 && freeLeft ? "Generate free video" : "Generate with Kling"}
            </Button>
          </div>
        </div>
        {last4 === null && freeLeft && (
          <p className="text-sm text-muted-foreground">
            Your first video is on us (5 s, 720p). After that, add your Kling API key in <Link to="/settings" className="text-rec hover:underline">Settings</Link>.
          </p>
        )}
        {last4 === null && !freeLeft && (
          <p className="text-sm text-muted-foreground">
            Add your Kling API key in <Link to="/settings" className="text-rec hover:underline">Settings</Link> to generate here.
            Or copy the prompt into Kling and upload the take.
          </p>
        )}
        {!sheet && (
          <p className="text-sm text-muted-foreground">Tip: upload a character sheet first so Kling keeps your character consistent.</p>
        )}

        {takes.length === 0 ? (
          <div className="grid min-h-48 place-items-center rounded-xl border border-dashed border-border text-muted-foreground">
            <div className="flex items-center gap-2"><Film className="size-4" /> No takes yet.</div>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2">
            {takes.map((t) => (
              <div key={t.id} className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="aspect-video bg-black">
                  {t.status === "ready" && t.path && urls[t.path] ? (
                    <video src={urls[t.path]} controls playsInline preload="metadata" className="size-full object-contain" />
                  ) : (
                    <div className="grid size-full place-items-center p-6 text-center text-sm text-muted-foreground">
                      {t.status === "pending" ? (
                        <div><Loader2 className="mx-auto mb-2 animate-spin" />Kling is rendering. Checking every 10 s.</div>
                      ) : t.status === "failed" ? (
                        <span className="text-destructive">{t.error ?? "Generation failed"}</span>
                      ) : <Film />}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <StatusBadge status={t.status} />
                  <span className="text-xs text-muted-foreground">
                    {t.kling_task_id ? "Kling" : "Uploaded"} · {new Date(t.created_at).toLocaleString()}
                  </span>
                </div>
                {t.status === "failed" && t.error && t.path && (
                  <p className="px-5 pb-4 text-xs text-destructive">{t.error}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {ad.prompts && (
        <section className="space-y-5">
          <h2 className="text-4xl">Prompts</h2>
          <PromptBlock title="Character sheet prompt" text={ad.prompts.sheet_prompt} />
          <PromptBlock title="Video prompt" text={videoPrompt} />
        </section>
      )}
    </div>
  )
}

function FilePick({ accept, onFile, children }: {
  accept: string; onFile: (f: File) => void; children: (open: () => void) => React.ReactNode
}) {
  const ref = useRef<HTMLInputElement>(null)
  return (
    <>
      <input ref={ref} type="file" accept={accept} hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f) onFile(f)
          e.target.value = ""
        }} />
      {children(() => ref.current?.click())}
    </>
  )
}

const IMAGE_LIMIT = 4

function RefCard({ title, asset, url, busy, onFile, making, canMake, onMake }: {
  title: string; asset?: Asset; url?: string; busy: boolean; onFile: (f: File) => void
  making: boolean; canMake: boolean; onMake: () => void
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="grid aspect-video place-items-center bg-background">
        {making ? (
          <div className="text-center text-sm text-muted-foreground">
            <Loader2 className="mx-auto mb-2 animate-spin" />Drawing it. About a minute.
          </div>
        ) : url ? <img src={url} alt={title} className="size-full object-contain" />
          : <ImageUp className="size-6 text-muted-foreground" />}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div>
          <p className="font-medium">{title}</p>
          <p className="text-xs text-muted-foreground">{asset ? "Latest upload shown" : "Image, optional"}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={onMake} disabled={!canMake || making}>
            {making ? <Loader2 className="animate-spin" /> : <Sparkles />} Generate with AI
          </Button>
          <FilePick accept="image/*" onFile={onFile}>
            {(open) => (
              <Button variant="outline" size="sm" onClick={open} disabled={busy || making}>
                {busy ? <Loader2 className="animate-spin" /> : <Upload />} {asset ? "Replace" : "Upload"}
              </Button>
            )}
          </FilePick>
        </div>
      </div>
    </div>
  )
}
