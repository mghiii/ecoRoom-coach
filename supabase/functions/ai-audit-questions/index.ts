import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { housing_profile, past_audits, current_answers } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const pastSummary = (past_audits || []).map((a: any, i: number) => 
      `Audit #${i + 1} (${new Date(a.created_at).toLocaleDateString('fr-FR')}): ${JSON.stringify(a.answers)}`
    ).join('\n');

    const systemPrompt = `Tu es un expert en efficacité énergétique résidentielle. Tu génères des questions d'audit personnalisées pour évaluer la performance énergétique d'un logement.

Profil du logement: ${JSON.stringify(housing_profile || {})}

Historique des audits passés:
${pastSummary || 'Aucun audit précédent'}

Réponses actuelles de cet audit: ${JSON.stringify(current_answers || {})}

Règles:
- Génère exactement 5 questions pertinentes et progressives
- Chaque question doit avoir 3-5 options de réponse
- Adapte les questions en fonction des audits passés (ne pas répéter les mêmes)
- Propose des questions de plus en plus précises au fil des audits
- Inclus un tip/conseil pour chaque question
- Catégorise chaque question (chauffage, eau, énergie, isolation, habitudes)

Réponds en JSON avec ce format exact:
{
  "questions": [
    {
      "key": "unique_key",
      "label": "La question",
      "icon": "flame|droplets|zap|thermometer|sun|plug|leaf",
      "options": ["Option 1", "Option 2", "Option 3"],
      "tip": "Conseil utile",
      "category": "chauffage|eau|énergie|isolation|habitudes"
    }
  ],
  "recommendations": [
    {
      "title": "Recommandation",
      "description": "Description détaillée",
      "priority": "haute|moyenne|basse",
      "estimated_savings": "XX€/an"
    }
  ],
  "scores": {
    "chauffage": 0-100,
    "eau": 0-100,
    "energie": 0-100,
    "isolation": 0-100,
    "habitudes": 0-100,
    "global": 0-100
  }
}`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: current_answers && Object.keys(current_answers).length > 0 
            ? `Voici les réponses déjà données dans cet audit: ${JSON.stringify(current_answers)}. Génère les prochaines questions et les recommandations finales.`
            : `Génère les 5 premières questions pour ce nouvel audit.` 
          },
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Trop de requêtes, réessayez dans quelques instants." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    
    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in AI response");
    
    const parsed = JSON.parse(jsonMatch[0]);
    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ai-audit-questions error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
