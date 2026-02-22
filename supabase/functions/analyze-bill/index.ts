import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { imageUrl } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `Tu es un assistant spécialisé dans l'analyse de factures d'énergie et d'eau. Analyse l'image fournie et extrait:
- Le type de facture (electricity, water, ou gas)
- La consommation (en kWh ou m³)
- Le montant total en euros

Réponds UNIQUEMENT en JSON valide avec ce format exact:
{"type": "electricity|water|gas", "amount": number, "cost": number}

Si tu ne peux pas extraire les données, réponds: {"type": "electricity", "amount": 0, "cost": 0}`
          },
          {
            role: "user",
            content: [
              { type: "text", text: "Analyse cette facture et extrais les données de consommation." },
              { type: "image_url", image_url: { url: imageUrl } }
            ]
          }
        ],
        tools: [{
          type: "function",
          function: {
            name: "extract_bill_data",
            description: "Extract consumption data from a utility bill",
            parameters: {
              type: "object",
              properties: {
                type: { type: "string", enum: ["electricity", "water", "gas"] },
                amount: { type: "number", description: "Consumption amount in kWh or m³" },
                cost: { type: "number", description: "Total cost in euros" },
              },
              required: ["type", "amount", "cost"],
            },
          },
        }],
        tool_choice: { type: "function", function: { name: "extract_bill_data" } },
      }),
    });

    if (!response.ok) {
      const t = await response.text();
      console.error("AI error:", response.status, t);
      return new Response(JSON.stringify({ type: "electricity", amount: 0, cost: 0 }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    
    if (toolCall?.function?.arguments) {
      const result = JSON.parse(toolCall.function.arguments);
      return new Response(JSON.stringify(result), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    // Fallback: try parsing content
    const content = data.choices?.[0]?.message?.content || "";
    try {
      const parsed = JSON.parse(content);
      return new Response(JSON.stringify(parsed), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    } catch {
      return new Response(JSON.stringify({ type: "electricity", amount: 0, cost: 0 }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
  } catch (e) {
    console.error("analyze-bill error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Erreur" }), { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  }
});
