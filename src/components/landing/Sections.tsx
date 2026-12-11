import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Cloud,
  Database,
  Gift,
  KeyRound,
  Lock,
  MessageSquareOff,
  Mic,
  MonitorSmartphone,
  Play,
  Radio,
  ServerCog,
  ShieldOff,
} from "lucide-react";
import { Wordmark } from "./Hero";
import { display, mono, pillPrimary } from "./styles";
import type { FeaturedAd } from "./useFeaturedAd";

function SectionHead({ eyebrow, title, lead }: { eyebrow: string; title: ReactNode; lead?: string }) {
  return (
    <div className="max-w-[760px]">
      <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {eyebrow}
      </p>
      <h2
        className="mt-3 text-[44px] uppercase leading-[0.95] tracking-[-0.015em] text-foreground sm:text-[64px]"
        style={display}
      >
        {title}
      </h2>
      {lead && <p className="mt-5 max-w-[60ch] text-[18px] leading-[1.6] text-muted-foreground">{lead}</p>}
    </div>
  );
}

function StepLabel({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <div className="mt-5">
      <div className="flex items-baseline gap-3">
        <span className="text-[14px] font-semibold tabular-nums text-muted-foreground">
          {n}
        </span>
        <h3 className="text-[22px] uppercase leading-6 text-foreground">{title}</h3>
      </div>
      <p className="mt-2 text-[16px] leading-[1.55] text-muted-foreground">{body}</p>
    </div>
  );
}

function MockField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 rounded-md border border-border bg-background px-3 py-2 text-[13px] leading-5 text-foreground">
        {value}
      </div>
    </div>
  );
}

/** Brief → Sheet → Video strip, right under the hero. */
export function Showcase({ ad }: { ad: FeaturedAd | null }) {
  return (
    <section id="how-it-works" className="scroll-mt-8 px-5 pb-[120px] pt-20 sm:pt-28">
      <div className="mx-auto max-w-[1240px]">
        <SectionHead
          eyebrow="How it works"
          title={
            <>
              Brief <span className="text-muted-foreground">→</span> Sheet <span className="text-muted-foreground">→</span> Video
            </>
          }
          lead="One brief in. A character that stays on model and a finished take out. No tab juggling."
        />

        <div className="mt-14 grid gap-8 md:grid-cols-3 md:gap-5">
          {/* 1. brief form mock */}
          <div>
            <div className="flex aspect-[4/3] flex-col justify-between gap-3 rounded-xl border border-border bg-card p-5">
              <div className="grid grid-cols-2 gap-3">
                <MockField label="Product" value="Supabase" />
                <MockField label="Format" value="16:9 · 5 s" />
              </div>
              <MockField label="Character" value="Vexa, android dev" />
              <MockField label="The joke" value="Losing a hackathon until it clicks" />
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[12px] text-muted-foreground">
                  <span className="relative h-4 w-7 rounded-full bg-muted-foreground/60">
                    <span className="absolute right-0.5 top-0.5 h-3 w-3 rounded-full bg-foreground" />
                  </span>
                  No dialogue
                </span>
                <span className="rounded-md bg-rec px-3 py-1 text-[12px] font-semibold text-rec-foreground">
                  Write prompts
                </span>
              </div>
            </div>
            <StepLabel n="01" title="Brief" body="Product, character, the joke, length and format. Thirty seconds of typing." />
          </div>

          {/* 2. character sheet */}
          <div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-secondary">
              <img
                src="/showcase/vexa-sheet.webp" decoding="async"
                alt="Character sheet for Vexa: front, side and back views plus four facial expressions."
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <span
                className="absolute left-3 top-3 rounded-md bg-background px-2.5 py-1 text-[12px] font-medium text-foreground"
              >
                sheet · vexa
              </span>
            </div>
            <StepLabel
              n="02"
              title="Sheet"
              body="A turnaround and expression sheet that locks the character. It rides along as the reference for every take."
            />
          </div>

          {/* 3. video */}
          <div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-black">
              {ad?.videoUrl ? (
                <video
                  src={ad.videoUrl}
                  poster="/showcase/rook-poster.webp"
                  muted
                  loop
                  playsInline
                  preload="none"
                  onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                  onMouseLeave={(e) => e.currentTarget.pause()}
                  className="h-full w-full object-cover"
                />
              ) : (
                <>
                  <img
                    src="/showcase/vexa-sheet.webp" decoding="async"
                    alt=""
                    loading="lazy"
                    className="h-full w-full scale-[1.6] object-cover object-[88%_18%]"
                    style={{ filter: "brightness(0.5) blur(1px)" }}
                  />
                  <div className="ud-scanlines absolute inset-0" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-foreground text-background">
                      <Play className="ml-0.5 h-6 w-6" fill="currentColor" />
                    </span>
                  </div>
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-white/10">
                    <div className="h-full w-2/5 bg-rec" />
                  </div>
                </>
              )}
              <span
                className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-md bg-background px-2.5 py-1 text-[12px] font-medium text-foreground"
              >
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-rec" />
                Rendered with Kling
              </span>
            </div>
            <StepLabel
              n="03"
              title="Video"
              body="Press Generate. Your key renders the take, and it lands in your library the moment it's done."
            />
          </div>
        </div>
      </div>
    </section>
  );
}

const guards = [
  { icon: MessageSquareOff, title: "Silent means silent", body: "Nobody talks, the mouth stays shut." },
  { icon: Mic, title: "Speech in sync", body: "Somebody talks, the lips follow the line." },
  { icon: MonitorSmartphone, title: "Screen in view", body: "Your product's screen stays on camera." },
  { icon: ShieldOff, title: "No logos", body: "No brand marks in the video. Names go on the page." },
];

export function Guards() {
  return (
    <section className="relative isolate overflow-hidden px-5 py-[120px]">
      <div className="mx-auto max-w-[1240px]">
        <SectionHead
          eyebrow="Guards built in"
          title="Rules the model can't forget."
          lead="Every prompt carries the same guard rails, so your take behaves the first time."
        />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {guards.map(({ icon: Icon, title, body }) => (
            <article
              key={title}
              className="rounded-xl border border-border bg-card p-6"
            >
              <Icon className="h-6 w-6 text-foreground" strokeWidth={1.5} />
              <h3 className="mt-8 text-[20px] uppercase leading-7 text-foreground">{title}</h3>
              <p className="mt-1 text-[16px] leading-[1.55] text-muted-foreground">{body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BringYourKeys() {
  return (
    <section className="px-5 pb-[120px] pt-8">
      <div className="mx-auto max-w-[1240px]">
        <div className="grid gap-10 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-16">
          <SectionHead
            eyebrow="Bring your own keys"
            title="Your keys. Our vault. Your first video's on us."
            lead="Paste your Kling and ElevenLabs keys once. They live server-side, behind Edge Functions. The browser never sees them again."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-6">
              <ServerCog className="h-6 w-6 text-foreground" strokeWidth={1.5} />
              <h3 className="mt-8 text-[20px] uppercase leading-7 text-foreground">Server-side only</h3>
              <p className="mt-1 text-[16px] leading-[1.55] text-muted-foreground">
                Stored encrypted. You only ever see the last four characters.
              </p>
              <div
                className="mt-5 flex items-center justify-between rounded-md border border-border bg-background px-3 py-2 text-[13px] text-muted-foreground"
                style={mono}
              >
                <span>kling_key</span>
                <span className="text-foreground">••••••••3f9a</span>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-xl border border-border bg-card p-6">
              <Gift className="relative h-6 w-6 text-foreground" strokeWidth={1.5} />
              <h3 className="relative mt-8 text-[20px] uppercase leading-7 text-foreground">First video free</h3>
              <p className="relative mt-1 text-[16px] leading-[1.55] text-muted-foreground">
                No key yet? Render your first take on us, then bring your own.
              </p>
              <span
                className="relative mt-5 inline-flex items-center gap-1.5 rounded-md border border-border bg-secondary px-2 py-0.5 text-[13px] font-medium text-foreground"
              >
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-rec" />
                1 free render
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const stack = [
  { icon: Lock, title: "Auth", body: "Email sign-in. Your ads are yours." },
  { icon: Database, title: "Postgres + RLS", body: "Row level security on every ad and asset." },
  { icon: Cloud, title: "Storage", body: "Sheets, screens and takes in a private bucket." },
  { icon: KeyRound, title: "Edge Functions", body: "They hold the keys. The browser never does." },
  { icon: Radio, title: "Realtime", body: "Your library updates the second a take is ready." },
];

export function BuiltOnSupabase() {
  return (
    <section className="px-5 pb-[120px] pt-8">
      <div className="mx-auto max-w-[1240px]">
        <div className="grid gap-12 lg:grid-cols-[1fr_640px] lg:gap-16">
          <SectionHead eyebrow="Built on Supabase" title="One backend, five jobs." />
          <ul className="divide-y divide-border border-y border-border">
            {stack.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex items-start gap-4 py-6">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border text-foreground">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
                </span>
                <div>
                  <h3 className="text-[22px] uppercase leading-6 text-foreground">{title}</h3>
                  <p className="mt-1.5 text-[16px] leading-6 text-muted-foreground">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="relative isolate mt-[120px] flex flex-col items-center overflow-hidden rounded-2xl border border-border bg-card px-6 py-20 text-center">
          <h2
            className="max-w-[820px] text-[44px] uppercase leading-[0.95] tracking-[-0.015em] text-foreground sm:text-[72px]"
            style={display}
          >
            Slightly unstable. Very on model.
          </h2>
          <Link to="/studio" className={`${pillPrimary} mt-8 h-14 px-8 text-[17px]`}>
            Make your first ad — free
            <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="px-5 pb-[15px]">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-2 border-t border-border py-6 text-[13px] leading-[18px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <Wordmark size="sm" />
        <span>Supabase Builder Day · San Salvador · Dec 10, 2026</span>
      </div>
    </footer>
  );
}
