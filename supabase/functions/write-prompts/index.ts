import { cors, json } from "../_shared/http.ts";
import { guardVideo, videoPromptText, type VideoPrompt } from "../_shared/guard.ts";

const SYSTEM = `You write prompts for short character ads made with AI image and video tools.
Return three things:
1. sheet_prompt: a complete, ready-to-paste prompt for an image model (GPT Image, Midjourney, Nano Banana) that returns ONE landscape 3:2 CHARACTER CHEAT SHEET for this character. Write it as a layout spec, panel by panel, with exact contents:
   - Style line first: art style matching the character (e.g. clean semi-realistic anime, cel shading, crisp lineart), dark charcoal background with subtle texture, panels with thin borders and rounded corners, bold condensed uppercase panel labels, consistent lighting.
   - Top left: the character's NAME in large stylized lettering, "CHARACTER CHEAT SHEET" under it, and a large hero portrait (chest up, signature expression).
   - Top right panel "BASIC INFO": NAME, AGE, BUILD, HEIGHT (metric and imperial), ROLE, filled with concrete values.
   - Panel "COLOR PALETTE": 5 labeled swatches (hair, skin, primary outfit, secondary outfit, accent) with color names.
   - Panel "TURNAROUND": full body front, 3/4, side, back, same pose and scale, with a height ruler.
   - Panel "EXPRESSIONS": 5 labeled head shots (e.g. Neutral, Smirk, Laugh, Thinking, Surprised), mouths closed except the laugh.
   - Panel "OUTFIT VARIATIONS": 4 labeled full-body outfits, the first being the outfit used in the ad.
   - Panel "DETAILS": 6 labeled close-ups (eyes, hair, hands, signature accessory, logo or print, fabric).
   Describe the character's face, hair, build, skin tone and signature outfit precisely and repeat the same identity in every panel. Text in the sheet: only the labels and values above, spelled exactly. No real brands unless the brief names one, no watermark. Original character only: never a copyrighted character or a real person.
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
