import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { Loader2, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { functionError, supabase } from "@/lib/supabase"
import type { Brief, Format, Prompts } from "@/lib/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Field, inputClass, textareaClass } from "@/components/app/Field"
import { CopyButton, PromptBlock } from "@/components/app/CopyButton"
import { QuickAd } from "@/components/app/QuickAd"
import { cn } from "@/lib/utils"

const empty: Brief = {
  product: "", what: "", character: "", joke: "", language: "English",
  seconds: 5, format: "16:9", script: "", reference: "", noDialogue: true,
}

export default function Studio() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<"brief" | "quick">("brief")
  const [brief, setBrief] = useState<Brief>(empty)
  const [writing, setWriting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [prompts, setPrompts] = useState<Prompts | null>(null)

  const set = <K extends keyof Brief>(k: K, v: Brief[K]) => setBrief((b) => ({ ...b, [k]: v }))

  async function write(e: React.FormEvent) {
    e.preventDefault()
    setWriting(true)
    setPrompts(null)
    const body: Brief = {
      ...brief,
      seconds: Math.min(15, Math.max(3, Math.round(Number(brief.seconds) || 5))),
      script: brief.script?.trim() || undefined,
      reference: brief.reference?.trim() || undefined,
    }
    const { data, error } = await supabase.functions.invoke("write-prompts", { body })
    setWriting(false)
    if (error) return toast.error(await functionError(error))
    if (data?.error) return toast.error(String(data.error))
    setPrompts(data as Prompts)
  }

  async function save() {
    if (!prompts) return
    setSaving(true)
    const { data, error } = await supabase
      .from("ads")
      .insert({ title: prompts.title, brief, prompts, caption: prompts.caption })
      .select("id")
      .single()
    setSaving(false)
    if (error) return toast.error(error.message)
    toast.success("Ad saved")
    navigate(`/ads/${data.id}`)
  }

  return (
    <div className="space-y-12">
      <div>
        <h1 className="text-6xl leading-none">Studio</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          {mode === "brief"
            ? "Describe the ad. We write the character sheet prompt, the video prompt, a title and a caption, and can draw the sheet for you."
            : "Already have your character sheet? Upload it, say what happens, and we go straight to the video."}
        </p>
        <div role="tablist" aria-label="How to start" className="mt-6 inline-flex rounded-full border border-border bg-card p-1">
          {([["brief", "Start from a brief"], ["quick", "I have my images"]] as const).map(([m, label]) => (
            <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)}
              className={cn("h-10 rounded-full px-5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {mode === "quick" ? (
        <div className="max-w-2xl"><QuickAd /></div>
      ) : (
      <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
        <form onSubmit={write} className="space-y-6 rounded-xl border border-border bg-card p-7">
          <Field label="Product" htmlFor="product">
            <Input id="product" required className={inputClass} placeholder="Bluebird Bank app"
              value={brief.product} onChange={(e) => set("product", e.target.value)} />
          </Field>
          <Field label="What it does" htmlFor="what">
            <Textarea id="what" required className={textareaClass} placeholder="Splits the bill with friends in one tap"
              value={brief.what} onChange={(e) => set("what", e.target.value)} />
          </Field>
          <Field label="Character" htmlFor="character">
            <Textarea id="character" required className={textareaClass} placeholder="A tired clay pigeon in a tiny suit"
              value={brief.character} onChange={(e) => set("character", e.target.value)} />
          </Field>
          <Field label="The joke" htmlFor="joke">
            <Textarea id="joke" required className={textareaClass} placeholder="He pays for everyone, every time, until now"
              value={brief.joke} onChange={(e) => set("joke", e.target.value)} />
          </Field>

          <div className="grid gap-6 sm:grid-cols-3">
            <Field label="Language" htmlFor="language">
              <Input id="language" required className={inputClass}
                value={brief.language} onChange={(e) => set("language", e.target.value)} />
            </Field>
            <Field label="Seconds" htmlFor="seconds" hint="3 to 15">
              <Input id="seconds" type="number" min={3} max={15} required className={inputClass}
                value={brief.seconds} onChange={(e) => set("seconds", Number(e.target.value))} />
            </Field>
            <Field label="Format" htmlFor="format">
              <select id="format" className={`${inputClass} w-full border border-input text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50`}
                value={brief.format} onChange={(e) => set("format", e.target.value as Format)}>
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
            <Switch checked={brief.noDialogue} onCheckedChange={(v) => set("noDialogue", v)} />
          </div>

          {!brief.noDialogue && (
            <Field label="Script (optional)" htmlFor="script" hint="One line per spoken line. Used exactly as written.">
              <Textarea id="script" className={textareaClass}
                value={brief.script} onChange={(e) => set("script", e.target.value)} />
            </Field>
          )}
          <Field label="Screen or background reference (optional)" htmlFor="reference">
            <Textarea id="reference" className={textareaClass} placeholder="The app's home screen with a big green Split button"
              value={brief.reference} onChange={(e) => set("reference", e.target.value)} />
          </Field>

          <Button type="submit" size="lg" className="w-full" disabled={writing}>
            {writing ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {writing ? "Writing prompts…" : "Write prompts"}
          </Button>
        </form>

        <div className="space-y-5">
          {writing && (
            <div className="grid min-h-80 place-items-center rounded-xl border border-dashed border-border p-10 text-center">
              <div>
                <Loader2 className="mx-auto size-6 animate-spin text-rec" />
                <p className="font-display mt-4 text-3xl uppercase">Writing your ad</p>
                <p className="mt-2 text-sm text-muted-foreground">This takes about 20 seconds.</p>
              </div>
            </div>
          )}
          {!writing && !prompts && (
            <div className="grid min-h-80 place-items-center rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
              Your prompts will show up here.
            </div>
          )}
          {prompts && (
            <>
              <div className="rounded-xl border border-border bg-card p-7">
                <div className="flex items-start justify-between gap-4">
                  <h2 className="text-4xl leading-tight">{prompts.title}</h2>
                  <CopyButton text={prompts.title} />
                </div>
                <div className="mt-4 flex items-start justify-between gap-4">
                  <p className="text-muted-foreground">{prompts.caption}</p>
                  <CopyButton text={prompts.caption} />
                </div>
              </div>
              <PromptBlock title="Character sheet prompt" text={prompts.sheet_prompt} />
              <PromptBlock title="Video prompt" text={prompts.video_prompt} />
              <div className="flex gap-3">
                <Button size="lg" onClick={save} disabled={saving}>
                  {saving && <Loader2 className="animate-spin" />}
                  Save ad
                </Button>
                <Button size="lg" variant="outline" onClick={() => setPrompts(null)}>Discard</Button>
              </div>
            </>
          )}
        </div>
      </div>
      )}
    </div>
  )
}
