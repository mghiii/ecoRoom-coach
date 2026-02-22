import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { housing, consumptions, type } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    let prompt = "";
    const requestType = type || "prediction";
    
    if (requestType === "prediction") {
      prompt = `Tu es un expert en énergie. Basé sur ce profil logement:
${JSON.stringify(housing || {})}

Et ces données de consommation historiques:
${JSON.stringify(consumptions || [])}

Génère une prédiction de consommation pour les 3 prochains mois. Réponds en JSON.`;
    } else if (requestType === "weekly_tips") {
      prompt = `Tu es un coach énergie. Basé sur ce profil:
${JSON.stringify(housing || {})}

Génère 3 conseils personnalisés pour cette semaine, chacun avec un titre, une description courte, et une estimation d'économie. Réponds en JSON.`;
    } else if (requestType === "anomaly") {
      prompt = `Tu es un analyste énergie. Compare ces consommations:
${JSON.stringify(consumptions || [])}

Identifie les anomalies, pics inhabituels ou tendances. Réponds en JSON avec un résumé et des alertes.`;
    } else {
      prompt = `Tu es un expert en énergie. Analyse ce profil logement:
${JSON.stringify(housing || {})}

Et ces consommations:
${JSON.stringify(consumptions || [])}

Donne un résumé des insights énergétiques, des conseils et des prédictions. Réponds en JSON.`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "user", content: prompt }],
        tools: [{
          type: "function",
          function: {
            name: "energy_insight",
            description: "Return energy insights based on analysis type",
            parameters: {
              type: "object",
              properties: {
                predictions: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      month: { type: "string" },
                      estimated_cost: { type: "number" },
                      estimated_kwh: { type: "number" },
                      confidence: { type: "string" }
                    }
                  }
                },
                tips: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      description: { type: "string" },
                      savings: { type: "string" }
                    }
                  }
                },
                anomalies: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      type: { type: "string" },
                      message: { type: "string" },
                      severity: { type: "string", enum: ["info", "warning", "critical"] }
                    }
                  }
                },
                summary: { type: "string" }
              },
              additionalProperties: false
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "energy_insight" } },
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) return new Response(JSON.stringify({ error: "Rate limited" }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (status === 402) return new Response(JSON.stringify({ error: "Credits exhausted" }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI error: ${status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (toolCall) {
      const result = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify(result), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "No insights generated" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("ai-energy-insights error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
