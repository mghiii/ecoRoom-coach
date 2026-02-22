import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { Home, Loader2, Sparkles, TrendingDown, TrendingUp, ArrowRight, RefreshCw, Award, Scale, Zap, Droplets, Flame, ThermometerSun } from 'lucide-react';
import { toast } from 'sonner';

type Comparison = {
  your_score: number;
  average_score: number;
  best_score: number;
  categories: { name: string; yours: number; average: number; best: number }[];
  recommendations: { title: string; potential_savings: string; priority: string }[];
  summary: string;
  rank: string;
};

export default function HousingComparator() {
  const { user } = useAuth();
  const [housing, setHousing] = useState<any>(null);
  const [consumptions, setConsumptions] = useState<any[]>([]);
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [{ data: h }, { data: c }] = await Promise.all([
        supabase.from('housing_profiles').select('*').eq('user_id', user.id).single(),
        supabase.from('consumptions').select('*').eq('user_id', user.id),
      ]);
      setHousing(h);
      setConsumptions(c || []);
      if (h) fetchComparison(h, c || []);
    };
    load();
  }, [user]);

  const fetchComparison = async (h: any, c: any[]) => {
    setLoading(true);
    try {
      const { data } = await supabase.functions.invoke('ai-housing-comparator', {
        body: { housing: h, consumptions: c },
      });
      if (data) setComparison(data);
    } catch (e) {
      console.error(e);
      toast.error("Erreur lors de la comparaison");
    }
    setLoading(false);
  };

  const radarData = comparison?.categories.map(c => ({
    subject: c.name,
    'Votre logement': c.yours,
    'Moyenne': c.average,
    'Meilleur': c.best,
  })) || [];

  const barData = comparison?.categories.map(c => ({
    name: c.name,
    vous: c.yours,
    moyenne: c.average,
    meilleur: c.best,
  })) || [];

  const scoreColor = (score: number) => {
    if (score >= 80) return 'text-eco';
    if (score >= 50) return 'text-warning';
    return 'text-destructive';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold">Comparateur IA 🏠</h1>
          <p className="text-muted-foreground mt-1">Comparez avec des logements similaires</p>
        </div>
        <Button variant="outline" onClick={() => housing && fetchComparison(housing, consumptions)} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />Actualiser
        </Button>
      </div>

      {loading && (
        <Card className="glass-card">
          <CardContent className="p-12 text-center">
            <Loader2 className="h-10 w-10 animate-spin mx-auto mb-4 text-primary" />
            <p className="text-muted-foreground">L'IA analyse et compare votre logement...</p>
          </CardContent>
        </Card>
      )}

      {comparison && !loading && (
        <>
          {/* Score Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="glass-card border-primary/20">
                <CardContent className="p-6 text-center">
                  <Home className="h-8 w-8 mx-auto mb-2 text-primary" />
                  <p className="text-xs text-muted-foreground">Votre score</p>
                  <p className={`text-4xl font-display font-bold ${scoreColor(comparison.your_score)}`}>{comparison.your_score}</p>
                  <p className="text-xs text-muted-foreground mt-1">/100</p>
                </CardContent>
              </Card>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <Card className="glass-card">
                <CardContent className="p-6 text-center">
                  <Scale className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-xs text-muted-foreground">Moyenne similaire</p>
                  <p className="text-4xl font-display font-bold">{comparison.average_score}</p>
                  <p className="text-xs text-muted-foreground mt-1">/100</p>
                </CardContent>
              </Card>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <Card className="glass-card border-eco/20">
                <CardContent className="p-6 text-center">
                  <Award className="h-8 w-8 mx-auto mb-2 text-eco" />
                  <p className="text-xs text-muted-foreground">Meilleur score</p>
                  <p className="text-4xl font-display font-bold text-eco">{comparison.best_score}</p>
                  <p className="text-xs text-muted-foreground mt-1">/100</p>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Rank & Summary */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
            <Card className="glass-card border-primary/20">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 mb-2">
                  <Badge className="bg-primary text-primary-foreground">{comparison.rank}</Badge>
                  <Sparkles className="h-4 w-4 text-eco" />
                </div>
                <p className="text-sm">{comparison.summary}</p>
              </CardContent>
            </Card>
          </motion.div>

          {/* Radar Chart */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="glass-card">
              <CardHeader className="pb-3">
                <CardTitle className="font-display text-base">Comparaison multi-critères</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={radarData}>
                    <PolarGrid strokeDasharray="3 3" />
                    <PolarAngleAxis dataKey="subject" className="text-xs" />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} />
                    <Radar name="Votre logement" dataKey="Votre logement" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} />
                    <Radar name="Moyenne" dataKey="Moyenne" stroke="hsl(var(--muted-foreground))" fill="hsl(var(--muted-foreground))" fillOpacity={0.1} />
                    <Radar name="Meilleur" dataKey="Meilleur" stroke="hsl(var(--eco))" fill="hsl(var(--eco))" fillOpacity={0.1} />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>

          {/* Bar comparison */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <Card className="glass-card">
              <CardHeader className="pb-3">
                <CardTitle className="font-display text-base">Détails par catégorie</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="name" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                    <Legend />
                    <Bar dataKey="vous" name="Vous" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="moyenne" name="Moyenne" fill="hsl(var(--muted-foreground))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="meilleur" name="Meilleur" fill="hsl(var(--eco))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </motion.div>

          {/* Recommendations */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
            <Card className="glass-card border-eco/20">
              <CardHeader className="pb-3">
                <CardTitle className="font-display text-base flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-eco" />Recommandations IA pour vous améliorer
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {comparison.recommendations.map((r, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.1 }}
                      className="flex items-center gap-3 p-3 rounded-lg bg-eco/5 border border-eco/10">
                      <ArrowRight className="h-4 w-4 text-eco flex-shrink-0" />
                      <div className="flex-1">
                        <p className="font-medium text-sm">{r.title}</p>
                        <p className="text-xs text-eco">{r.potential_savings}</p>
                      </div>
                      <Badge variant="secondary" className="text-xs">{r.priority}</Badge>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </>
      )}

      {!comparison && !loading && (
        <Card className="glass-card">
          <CardContent className="p-12 text-center">
            <Home className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30" />
            <p className="text-muted-foreground">Complétez votre profil logement pour lancer la comparaison IA</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
