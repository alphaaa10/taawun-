// Optional Supabase Edge Function template for Option 2 (pgvector semantic search).
// Generates a 1536-dim embedding when a business listing is saved, so free-form
// queries like "my kitchen sink is flooding" match plumbers with zero keyword overlap.
//
// Store OPENAI_API_KEY and SUPABASE_SERVICE_ROLE_KEY strictly as Supabase secrets:
//   supabase secrets set OPENAI_API_KEY=... SUPABASE_SERVICE_ROLE_KEY=...
//   supabase functions deploy embed-business

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  }

  const { businessId, text } = await req.json();
  const openaiKey = Deno.env.get("OPENAI_API_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  if (!openaiKey || !businessId || !text) {
    return new Response(JSON.stringify({ error: "Missing required input or secret" }), { status: 400 });
  }

  const embRes = await fetch("https://api.openai.com/v1/embeddings", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${openaiKey}`,
    },
    body: JSON.stringify({
      model: "text-embedding-3-small",
      input: String(text).slice(0, 2000),
    }),
  });
  const embJson = await embRes.json();
  const embedding = embJson.data?.[0]?.embedding;
  if (!embedding) {
    return new Response(JSON.stringify({ error: "Embedding generation failed" }), { status: 500 });
  }

  const admin = createClient(supabaseUrl, serviceKey);
  const { error } = await admin
    .from("businesses")
    .update({ embedding })
    .eq("id", businessId);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ ok: true, businessId }), {
    headers: { "Content-Type": "application/json" },
  });
});
