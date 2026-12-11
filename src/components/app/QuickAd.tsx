import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ImageUp, Loader2, Wand2, X } from "lucide-react"
import { toast } from "sonner"
import { functionError, supabase, useSession } from "@/lib/supabase"
import type { Brief, Format, Prompts } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Field, inputClass, textareaClass } from "@/components/app/Field"

/** For people who already have their character sheet: upload it and go straight to the video. */
export function QuickAd() {
  const navigate = useNavigate()
  const { user } = useSession()
  const [sheet, setSheet] = useState<File | null>(null)
  const [screen, setScreen] = useState<File | null>(null)
  const [product, setProduct] = useState("")
  const [happens, setHappens] = useState("")
  const [seconds, setSeconds] = useState(5)
  const [format, setFormat] = useState<Format>("16:9")
  const [noDialogue, setNoDialogue] = useState(true)
  const [script, setScript] = useState("")
  const [ownPrompt, setOwnPrompt] = useState("")
  const [step, setStep] = useState<string | null>(null)

  async function go(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    if (!sheet) return toast.error("Add your character sheet first.")
    const secs = Math.min(15, Math.max(3, Math.round(Number(seconds) || 5)))

    // 1. The video prompt: theirs as written, or ours from the short brief.
    let prompts: Prompts
    const brief: Brief = {
      product, what: happens, joke: happens, language: "English", seconds: secs, format,
      character: "The character exactly as shown in the uploaded character sheet (@image_1).",
      noDialogue, script: noDialogue ? undefined : script.trim() || undefined,
      reference: screen ? "The uploaded screen or background image (@image_2)." : undefined,
      hasScreen: !!screen,
    }
    if (ownPrompt.trim()) {
      prompts = { title: product, caption: "", sheet_prompt: "", dialogue: [], video: null,
        video_prompt: ownPrompt.trim(), seconds: secs, format }
    } else {
      setStep("Writing the video prompt…")
      const { data, error } = await supabase.functions.invoke("write-prompts", { body: brief })
      if (error || data?.error) {
        setStep(null)
        return toast.error(error ? await functionError(error) : String(data.error))
      }
      prompts = data as Prompts
    }

    // 2. Save the ad and the images.
    setStep("Uploading your images…")
    const { data: ad, error: adErr } = await supabase.from("ads")
      .insert({ title: prompts.title || product, brief, prompts, caption: prompts.caption })
      .select("id").single()
    if (adErr) {
      setStep(null)
      return toast.error(adErr.message)
    }
    for (const [kind, file] of [["sheet", sheet], ["screen", screen]] as const) {
      if (!file) continue
      const ext = (file.name.split(".").pop() || "png").toLowerCase()
      const path = `${user.id}/${ad.id}/${kind}-${Date.now()}.${ext}`
      const up = await supabase.storage.from("media").upload(path, file, { contentType: file.type || undefined })
      const row = up.error ? up : await supabase.from("assets").insert({ ad_id: ad.id, kind, path, status: "ready" })
      if (row.error) {
        setStep(null)
        toast.error(row.error.message)
        return navigate(`/ads/${ad.id}`)
      }
    }

    // 3. Render it.
    setStep("Sending it to Kling…")
    const { data: made, error: mkErr } = await supabase.functions.invoke("make-video", {
      body: { ad_id: ad.id, seconds: secs, resolution: "720p" },
    })
    setStep(null)
    if (mkErr || made?.error) {
      toast.error(mkErr ? await functionError(mkErr) : String(made.error))
    } else {
      toast.success(made?.free ? "Your free video is rendering. This takes a few minutes." : "Kling is making your video. This takes a few minutes.")
    }
    navigate(`/ads/${ad.id}`)
  }

  const busy = !!step
  return (
    <form onSubmit={go} className="space-y-6 rounded-xl border border-border bg-card p-7">
      <div className="grid gap-4 sm:grid-cols-2">
        <ImagePick label="Character sheet" hint="Required. Your character, any style." file={sheet} onFile={setSheet} />
        <ImagePick label="Screen or background" hint="Optional. The app screen or the place." file={screen} onFile={setScreen} />
      </div>

      <Field label="Product" htmlFor="q-product">
        <Input id="q-product" required className={inputClass} placeholder="Bluebird Bank app"
          value={product} onChange={(e) => setProduct(e.target.value)} />
      </Field>
      <Field label="What happens in the ad" htmlFor="q-happens">
        <Textarea id="q-happens" required={!ownPrompt.trim()} className={textareaClass}
          placeholder="She splits the dinner bill in one tap and the whole table cheers"
          value={happens} onChange={(e) => setHappens(e.target.value)} />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Seconds" htmlFor="q-seconds" hint="3 to 15">
          <Input id="q-seconds" type="number" min={3} max={15} required className={inputClass}
            value={seconds} onChange={(e) => setSeconds(Number(e.target.value))} />
        </Field>
        <Field label="Format" htmlFor="q-format">
          <select id="q-format" className={`${inputClass} w-full border border-input text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50`}
            value={format} onChange={(e) => setFormat(e.target.value as Format)}>
            <option value="16:9">16:9 landscape</option>
            <option value="9:16">9:16 vertical</option>
            <option value="1:1">1:1 square</option>
          </select>
        </Field>
      </div>

      <div className="flex items-center justify-between rounded-2xl bg-secondary px-4 py-3.5">
        <div>
          <p className="text-sm font-medium">No dialogue</p>
          <p className="text-xs text-muted-foreground">Silent ad, mouth closed, room sound only.</p>
        </div>
        <Switch checked={noDialogue} onCheckedChange={setNoDialogue} />
      </div>
      {!noDialogue && (
        <Field label="Script (optional)" htmlFor="q-script" hint="One line per spoken line. Used exactly as written.">
          <Textarea id="q-script" className={textareaClass} value={script} onChange={(e) => setScript(e.target.value)} />
        </Field>
      )}

      <details className="rounded-2xl bg-secondary px-4 py-3.5">
        <summary className="cursor-pointer text-sm font-medium">I have my own video prompt</summary>
        <div className="mt-3">
          <Textarea id="q-own" aria-label="Your video prompt" className={textareaClass}
            placeholder="Call your character sheet @image_1 and the screen @image_2."
            value={ownPrompt} onChange={(e) => setOwnPrompt(e.target.value)} />
          <p className="mt-2 text-xs text-muted-foreground">Sent to Kling as written. Leave empty and we write it for you.</p>
        </div>
      </details>

      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Wand2 />}
        {step ?? "Make the video"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Uses your Kling key, or your free video if you haven't used it.
      </p>
    </form>
  )
}

function ImagePick({ label, hint, file, onFile }: {
  label: string; hint: string; file: File | null; onFile: (f: File | null) => void
}) {
  const ref = useRef<HTMLInputElement>(null)
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])
  return (
    <div>
      <input ref={ref} type="file" accept="image/*" hidden
        onChange={(e) => { onFile(e.target.files?.[0] ?? null); e.target.value = "" }} />
      <div className="relative">
        <button type="button" onClick={() => ref.current?.click()}
          className="grid aspect-video w-full place-items-center overflow-hidden rounded-xl border border-dashed border-border bg-background transition-colors hover:border-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {url ? <img src={url} alt={label} className="size-full object-contain" />
            : <ImageUp className="size-6 text-muted-foreground" />}
        </button>
        {file && (
          <button type="button" onClick={() => onFile(null)} aria-label={`Remove ${label}`}
            className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-background/80 text-foreground hover:bg-background">
            <X className="size-4" />
          </button>
        )}
      </div>
      <p className="mt-2 text-sm font-medium">{label}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  )
}
