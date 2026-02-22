import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { stats, consumptions, users, month, year } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const prompt = `Tu es un analyste expert en énergie résidentielle. Génère un rapport mensuel détaillé pour la plateforme EcoHome Coach.

Mois: ${month || new Date().getMonth() + 1}/${year || new Date().getFullYear()}

Statistiques:
- Utilisateurs: ${stats?.users || 0}
- Conseils disponibles: ${stats?.tips || 0}
- Actions complétées: ${stats?.actions || 0}
- Économies potentielles: ${stats?.totalEuros || 0}€

Consommations: ${JSON.stringify((consumptions || []).slice(0, 30))}
Utilisateurs récents: ${JSON.stringify((users || []).slice(0, 15))}

Génère un rapport JSON structuré:
{
  "title": "Rapport Mensuel EcoHome Coach - [Mois Année]",
  "date": "Date du rapport",
  "executive_summary": "Résumé exécutif en 3-4 phrases",
  "kpis": [{"label": "...", "value": "...", "trend": "up|down|stable", "comment": "..."}],
  "consumption_analysis": {
    "total_kwh": number,
    "total_cost": number,
    "breakdown": [{"type": "...", "amount": number, "cost": number, "percentage": number}],
    "commentary": "Analyse détaillée"
  },
  "user_engagement": {
    "active_rate": "X%",
    "top_actions": ["..."],
    "commentary": "Analyse de l'engagement"
  },
  "anomalies": [{"description": "...", "severity": "high|medium|low", "recommendation": "..."}],
  "recommendations": [{"title": "...", "description": "...", "expected_impact": "...", "priority": "high|medium|low"}],
  "forecast": {
    "next_month_cost": "X€",
    "next_month_savings": "X€",
    "commentary": "Prévisions"
  },
  "conclusion": "Conclusion et prochaines étapes"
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
      parsed = { title: "Rapport EcoHome", executive_summary: content, kpis: [], consumption_analysis: {}, recommendations: [], anomalies: [], forecast: {}, conclusion: "" };
    }

    return new Response(JSON.stringify(parsed), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("ai-admin-report error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
