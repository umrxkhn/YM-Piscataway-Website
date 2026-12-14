import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: Record<string, string>, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return jsonResponse({ error: "Method not allowed" }, 405);

  try {
    const body = await request.json();
    const path = typeof body?.path === "string" ? body.path.trim() : "";

    if (!path || path.length > 1024 || path.startsWith("/") || path.includes("..") || /^https?:\/\//i.test(path)) {
      return jsonResponse({ error: "Invalid photo path" }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) return jsonResponse({ error: "Photo service unavailable" }, 500);

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: settings, error: settingsError } = await supabase
      .from("wrapped_settings")
      .select("published")
      .eq("id", "piscataway-2026")
      .maybeSingle();

    if (settingsError) {
      console.error("Unable to verify Wrapped publication", settingsError);
      return jsonResponse({ error: "Photo service unavailable" }, 500);
    }
    if (!settings?.published) return jsonResponse({ error: "Photo not found" }, 404);

    const { data: slide, error: slideError } = await supabase
      .from("wrapped_slides")
      .select("id")
      .eq("image_url", path)
      .eq("is_visible", true)
      .limit(1)
      .maybeSingle();

    if (slideError) {
      console.error("Unable to verify Wrapped photo", slideError);
      return jsonResponse({ error: "Photo service unavailable" }, 500);
    }
    if (!slide) return jsonResponse({ error: "Photo not found" }, 404);

    const { data, error } = await supabase.storage.from("wrapped-photos").createSignedUrl(path, 60 * 60);
    if (error || !data?.signedUrl) {
      console.error("Unable to sign Wrapped photo", error);
      return jsonResponse({ error: "Photo not found" }, 404);
    }

    return jsonResponse({ signedUrl: data.signedUrl }, 200);
  } catch {
    return jsonResponse({ error: "Invalid request" }, 400);
  }
});
