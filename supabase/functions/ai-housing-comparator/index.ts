import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { housing, consumptions } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const prompt = `Tu es un expert en performance énergétique des logements en France. Compare ce logement avec des logements similaires (même type, surface, nombre d'occupants).

Profil logement: ${JSON.stringify(housing)}
Consommations: ${JSON.stringify(consumptions)}

Analyse les catégories: Électricité, Chauffage, Eau, Isolation, Habitudes éco. Note chaque catégorie sur 100. Compare avec la moyenne nationale et les meilleurs logements similaires. Donne un classement et des recommandations concrètes pour s'améliorer.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "user", content: prompt }],
        tools: [{
          type: "function",
          function: {
            name: "housing_comparison",
            description: "Return housing comparison results",
            parameters: {
              type: "object",
              properties: {
                your_score: { type: "number" },
                average_score: { type: "number" },
                best_score: { type: "number" },
                rank: { type: "string" },
                summary: { type: "string" },
                categories: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      yours: { type: "number" },
                      average: { type: "number" },
                      best: { type: "number" }
                    },
                    required: ["name", "yours", "average", "best"],
                    additionalProperties: false
                  }
                },
                recommendations: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      title: { type: "string" },
                      potential_savings: { type: "string" },
                      priority: { type: "string", enum: ["haute", "moyenne", "basse"] }
                    },
                    required: ["title", "potential_savings", "priority"],
                    additionalProperties: false
                  }
                }
              },
              required: ["your_score", "average_score", "best_score", "rank", "summary", "categories", "recommendations"],
              additionalProperties: false
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "housing_comparison" } },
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

    return new Response(JSON.stringify({ error: "No comparison generated" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("housing-comparator error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
