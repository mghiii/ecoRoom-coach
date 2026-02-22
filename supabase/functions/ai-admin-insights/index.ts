import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { stats, users, consumptions } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const prompt = `Tu es un analyste IA expert en énergie résidentielle. Voici les statistiques globales de la plateforme EcoHome:

- Nombre d'utilisateurs: ${stats?.users || 0}
- Nombre de conseils: ${stats?.tips || 0}
- Actions complétées: ${stats?.actions || 0}
- Économies potentielles totales: ${stats?.totalEuros || 0}€

Données de consommation agrégées: ${JSON.stringify(consumptions || [])}

Profils utilisateurs résumés: ${JSON.stringify((users || []).slice(0, 20))}

Génère une analyse complète au format JSON avec:
{
  "global_summary": "Résumé global de la plateforme (2-3 phrases)",
  "engagement_score": number (0-100),
  "trends": [{"label": "...", "value": "...", "change": "+X%" ou "-X%", "positive": true/false}],
  "recommendations": [{"title": "...", "description": "...", "priority": "high"|"medium"|"low", "impact": "..."}],
  "alerts": [{"type": "warning"|"info"|"success", "message": "..."}],
  "predictions": {"next_month_savings": "X€", "user_growth": "+X%", "engagement_trend": "up"|"stable"|"down"}
}

Réponds UNIQUEMENT avec le JSON, sans markdown.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limit exceeded" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "Payment required" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "{}";
    
    let parsed;
    try {
      const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
      parsed = JSON.parse(cleaned);
    } catch {
      parsed = { global_summary: content, engagement_score: 50, trends: [], recommendations: [], alerts: [], predictions: {} };
    }

    return new Response(JSON.stringify(parsed), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("ai-admin-insights error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
