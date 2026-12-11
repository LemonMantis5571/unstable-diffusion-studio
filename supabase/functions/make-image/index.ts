import { cors, json } from "../_shared/http.ts";
import { admin, userFrom } from "../_shared/kling.ts";

// Makes the character sheet or the screen/background reference with OpenAI images,
// on the house key, within a per-user allowance. Saves it as a ready asset.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const user = await userFrom(req);
  if (!user) return json({ error: "Sign in first." }, 401);
  const db = admin();
  let claimId: string | null = null;
  try {
    const { ad_id, kind } = await req.json();
    if (kind !== "sheet" && kind !== "screen") return json({ error: "kind must be sheet or screen." }, 400);
    const { data: ad } = await db.from("ads").select("*").eq("id", ad_id).eq("user_id", user.id).maybeSingle();
    if (!ad) return json({ error: "Ad not found." }, 404);

    const reference = String(ad.brief?.reference ?? "").trim();
    const prompt = kind === "sheet"
      ? String(ad.prompts?.sheet_prompt ?? "").trim()
      : reference && [
        `A single wide ${ad.prompts?.format === "9:16" ? "vertical" : "landscape"} reference image for a video ad: ${reference}.`,
        `It is the place or screen the character appears with. Clean composition, cinematic light, no people in the foreground.`,
        `Any on-screen text short, legible and spelled exactly. No watermark, no real brand logos unless named above.`,
      ].join(" ");
    if (!prompt) {
      return json({ error: kind === "sheet" ? "Write the prompts first." : "Add a screen or background reference to the brief first." }, 400);
    }

    const perUser = Number(Deno.env.get("IMAGE_LIMIT_PER_USER") ?? "4");
    const total = Number(Deno.env.get("IMAGE_LIMIT_TOTAL") ?? "200");
    const [{ count: mine }, { count: all }] = await Promise.all([
      db.from("image_gens").select("id", { count: "exact", head: true }).eq("user_id", user.id),
      db.from("image_gens").select("id", { count: "exact", head: true }),
    ]);
    if ((mine ?? 0) >= perUser) return json({ error: `You've used your ${perUser} AI images. Upload your own instead.` }, 402);
    if ((all ?? 0) >= total) return json({ error: "AI images are used up for now. Upload your own instead." }, 402);
    const { data: claim, error: claimErr } = await db.from("image_gens")
      .insert({ user_id: user.id, ad_id, kind }).select("id").single();
    if (claimErr) throw new Error(claimErr.message);
    claimId = claim.id;

    const size = kind === "screen" && ad.prompts?.format === "9:16" ? "1024x1536"
      : kind === "screen" && ad.prompts?.format === "1:1" ? "1024x1024" : "1536x1024";
    const res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: { Authorization: `Bearer ${Deno.env.get("OPENAI_API_KEY")}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: Deno.env.get("OPENAI_IMAGE_MODEL") ?? "gpt-image-2.6-sunburst",
        prompt: prompt.slice(0, 30000), size, quality: "medium", n: 1,
      }),
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const out = await res.json();
    const b64: string | undefined = out.data?.[0]?.b64_json;
    const bytes = b64
      ? Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
      : out.data?.[0]?.url ? new Uint8Array(await (await fetch(out.data[0].url)).arrayBuffer()) : null;
    if (!bytes) throw new Error("OpenAI returned no image.");

    const path = `${user.id}/${ad_id}/${kind}-ai-${Date.now()}.png`;
    const up = await db.storage.from("media").upload(path, bytes, { contentType: "image/png" });
    if (up.error) throw new Error(up.error.message);
    const { data: asset, error: aErr } = await db.from("assets")
      .insert({ ad_id, user_id: user.id, kind, path, status: "ready" }).select().single();
    if (aErr) throw new Error(aErr.message);
    return json({ asset, left: Math.max(0, perUser - (mine ?? 0) - 1) });
  } catch (e) {
    // A failed image doesn't use up the allowance.
    if (claimId) await db.from("image_gens").delete().eq("id", claimId);
    return json({ error: String((e as Error).message ?? e) }, 502);
  }
});
