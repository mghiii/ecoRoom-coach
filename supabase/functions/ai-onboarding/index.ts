import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { answers, step } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const prompt = `Tu es un assistant expert en énergie domestique. Basé sur les réponses de l'utilisateur à son onboarding:
${JSON.stringify(answers)}

Génère la prochaine question pertinente (étape ${step + 1}) pour mieux comprendre son logement et ses habitudes. 
La question doit être en français, personnalisée selon les réponses précédentes.

Réponds UNIQUEMENT en JSON valide avec ce format:
{
  "question": "La question à poser",
  "type": "options" ou "number" ou "text",
  "options": ["option1", "option2", ...] (si type=options),
  "key": "un_identifiant_unique",
  "icon": "home" ou "flame" ou "droplets" ou "zap" ou "thermometer",
  "tip": "Un conseil rapide lié à cette question (optionnel)"
}`;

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
            name: "generate_question",
            description: "Generate a personalized onboarding question",
            parameters: {
              type: "object",
              properties: {
                question: { type: "string" },
                type: { type: "string", enum: ["options", "number", "text"] },
                options: { type: "array", items: { type: "string" } },
                key: { type: "string" },
                icon: { type: "string" },
                tip: { type: "string" }
              },
              required: ["question", "type", "key", "icon"],
              additionalProperties: false
            }
          }
        }],
        tool_choice: { type: "function", function: { name: "generate_question" } },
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

    return new Response(JSON.stringify({ error: "No question generated" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("ai-onboarding error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
