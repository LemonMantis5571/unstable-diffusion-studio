import { cors, json } from "../_shared/http.ts";
import { guardVideo, videoPromptText, type VideoPrompt } from "../_shared/guard.ts";

const SYSTEM = `You write prompts for short character ads made with AI image and video tools.
Return three things:
1. sheet_prompt: an image prompt for a character turnaround sheet (front, side, back, 3/4, expressions) on a plain background, ready for an image model. Original character only: never a copyrighted or real person.
2. dialogue: the spoken lines with start/end seconds (empty if no dialogue).
3. video: a Kling video prompt as JSON: one continuous shot, a timed timeline that covers the whole length, camera per beat, what the mouth does in every beat, a sound line and an avoid list.
Rules:
- If the ad is about a screen or app, the camera must see the screen the whole time.
- Never put logos or readable text in the video. The product name goes on the web page.
- Never describe the face as painted-on, lip flap, restrained, subtle, minimal, limited or stiff. Stiffness, if any, goes on the body.
- Keep any retro style light. Never say "real PS2 capture".
- With dialogue: spoken beats have the mouth in sync with every word; silent beats keep the mouth closed.
- With no dialogue: every beat silent, mouth closed, calm neutral face; room sound with no clear words.
Also write a short title and a one-line caption for the web page.`;

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["title", "caption", "sheet_prompt", "dialogue", "video"],
  properties: {
    title: { type: "string" },
    caption: { type: "string" },
    sheet_prompt: { type: "string" },
    dialogue: {
      type: "array",
      items: {
        type: "object", additionalProperties: false, required: ["start", "end", "line"],
        properties: { start: { type: "number" }, end: { type: "number" }, line: { type: "string" } },
      },
    },
    video: {
      type: "object",
      additionalProperties: false,
      required: ["scene", "style", "references", "timeline", "sound", "avoid"],
      properties: {
        scene: { type: "string" },
        style: { type: "string" },
        references: { type: "array", items: { type: "string" } },
        timeline: {
          type: "array",
          items: {
            type: "object", additionalProperties: false,
            required: ["start", "end", "action", "camera", "mouth", "line"],
            properties: {
              start: { type: "number" }, end: { type: "number" }, action: { type: "string" },
              camera: { type: "string" }, mouth: { type: "string" }, line: { type: ["string", "null"] },
            },
          },
        },
        sound: { type: "string" },
        avoid: { type: "array", items: { type: "string" } },
      },
    },
  },
};

export type Brief = {
  product: string; what: string; character: string; joke: string; language: string;
  seconds: number; format: "16:9" | "9:16" | "1:1"; script?: string; reference?: string;
  noDialogue: boolean; hasScreen?: boolean;
};

export async function writePrompts(brief: Brief) {
  const seconds = Math.min(15, Math.max(3, Math.round(Number(brief.seconds) || 5)));
  const script = (brief.script ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  const user = [
    `Product: ${brief.product}`, `What it does: ${brief.what}`, `Character: ${brief.character}`,
    `The joke: ${brief.joke}`, `Language of any dialogue: ${brief.language}`, `Length: ${seconds} seconds`,
    `Format: ${brief.format}`, `Dialogue: ${brief.noDialogue ? "NONE. No dialogue at all." : "yes"}`,
    script.length && !brief.noDialogue ? `Locked script, use these lines exactly and in order:\n${script.join("\n")}` : "",
    brief.reference ? `Screen or background reference: ${brief.reference}` : "",
  ].filter(Boolean).join("\n");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("OPENAI_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: Deno.env.get("OPENAI_MODEL") ?? "gpt-6-luna",
      messages: [{ role: "system", content: SYSTEM }, { role: "user", content: user }],
      response_format: { type: "json_schema", json_schema: { name: "ad_prompts", strict: true, schema } },
    }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const out = JSON.parse(data.choices[0].message.content);

  const video: VideoPrompt = guardVideo(out.video, {
    noDialogue: !!brief.noDialogue, seconds, script, hasScreen: brief.hasScreen ?? !!brief.reference,
  });
  const dialogue = brief.noDialogue
    ? []
    : video.timeline.filter((b) => b.line).map((b) => ({ start: b.start, end: b.end, line: b.line! }));
  return {
    title: out.title, caption: out.caption, sheet_prompt: out.sheet_prompt, dialogue,
    video, video_prompt: videoPromptText(video), seconds, format: brief.format,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const brief = (await req.json()) as Brief;
    return json(await writePrompts(brief));
  } catch (e) {
    return json({ error: String((e as Error).message ?? e) }, 500);
  }
});
