import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { housing, consumptions, actions_completed, goals } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const prompt = `Tu es un expert en efficacité énergétique résidentielle. Analyse le profil suivant et génère un plan d'action personnalisé sur 12 semaines (3 mois).

PROFIL LOGEMENT:
${JSON.stringify(housing || {})}

CONSOMMATIONS HISTORIQUES:
${JSON.stringify(consumptions || [])}

ACTIONS DÉJÀ COMPLÉTÉES: ${actions_completed || 0}

OBJECTIFS ACTUELS:
${JSON.stringify(goals || [])}

Génère un plan progressif avec 12 semaines, chaque semaine ayant des objectifs concrets et réalisables. Le plan doit être progressif (facile au début, plus ambitieux ensuite). Inclus des estimations d'économies réalistes basées sur les vraies données de consommation.`;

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
            name: "generate_action_plan",
            description: "Generate a 12-week personalized energy savings action plan",
            parameters: {
              type: "object",
              properties: {
                plan_title: { type: "string", description: "Titre du plan personnalisé" },
                estimated_total_savings: { type: "number", description: "Économies totales estimées en euros sur 3 mois" },
                estimated_co2_reduction: { type: "number", description: "Réduction CO2 estimée en kg" },
                difficulty_level: { type: "string", enum: ["débutant", "intermédiaire", "avancé"] },
                summary: { type: "string", description: "Résumé du plan en 2-3 phrases" },
                weeks: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      week_number: { type: "number" },
                      theme: { type: "string" },
                      objectives: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            title: { type: "string" },
                            description: { type: "string" },
                            estimated_savings_euros: { type: "number" },
                            category: { type: "string", enum: ["electricity", "water", "gas", "habits"] },
                            difficulty: { type: "string", enum: ["facile", "moyen", "difficile"] }
                          },
                          required: ["title", "description", "estimated_savings_euros", "category", "difficulty"]
                        }
                      },
                      weekly_target_euros: { type: "number" }
                    },
                    required: ["week_number", "theme", "objectives", "weekly_target_euros"]
                  }
                },
                monthly_milestones: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      month: { type: "number" },
                      target_savings: { type: "number" },
                      key_achievement: { type: "string" }
                    },
                    required: ["month", "target_savings", "key_achievement"]
                  }
                }
              },
              required: ["plan_title", "estimated_total_savings", "summary", "weeks", "monthly_milestones"],
              additionalProperties: false
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "generate_action_plan" } },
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

    return new Response(JSON.stringify({ error: "No plan generated" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("ai-action-plan error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
