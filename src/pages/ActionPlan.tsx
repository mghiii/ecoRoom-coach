import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { BrainCircuit, Target, TrendingDown, Leaf, Loader2, RefreshCw, Zap, Droplets, Flame, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

interface WeekObjective {
  title: string;
  description: string;
  estimated_savings_euros: number;
  category: string;
  difficulty: string;
}

interface Week {
  week_number: number;
  theme: string;
  objectives: WeekObjective[];
  weekly_target_euros: number;
}

interface ActionPlan {
  plan_title: string;
  estimated_total_savings: number;
  estimated_co2_reduction?: number;
  difficulty_level?: string;
  summary: string;
  weeks: Week[];
  monthly_milestones: { month: number; target_savings: number; key_achievement: string }[];
}

const categoryIcons: Record<string, any> = {
  electricity: Zap,
  water: Droplets,
  gas: Flame,
  habits: Leaf,
};

const categoryColors: Record<string, string> = {
  electricity: 'text-warning',
  water: 'text-info',
  gas: 'text-destructive',
  habits: 'text-eco',
};

export default function ActionPlanPage() {
  const { user } = useAuth();
  const [plan, setPlan] = useState<ActionPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [completedObjectives, setCompletedObjectives] = useState<Set<string>>(new Set());

  useEffect(() => {
    const saved = localStorage.getItem('ecohome_action_plan');
    if (saved) {
      try { setPlan(JSON.parse(saved)); } catch {}
    }
    const savedCompleted = localStorage.getItem('ecohome_completed_objectives');
    if (savedCompleted) {
      try { setCompletedObjectives(new Set(JSON.parse(savedCompleted))); } catch {}
    }
  }, []);

  const generatePlan = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [{ data: housing }, { data: consumptions }, { data: actions }, { data: goals }] = await Promise.all([
        supabase.from('housing_profiles').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('consumptions').select('*').eq('user_id', user.id).order('period_year').order('period_month'),
        supabase.from('user_actions').select('id').eq('user_id', user.id).eq('completed', true),
        supabase.from('user_goals').select('*').eq('user_id', user.id),
      ]);

      const { data, error } = await supabase.functions.invoke('ai-action-plan', {
        body: { housing, consumptions, actions_completed: actions?.length || 0, goals },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setPlan(data);
      localStorage.setItem('ecohome_action_plan', JSON.stringify(data));
      toast.success('Plan d\'action IA généré !');
    } catch (err: any) {
      toast.error('Erreur: ' + (err.message || 'Impossible de générer le plan'));
    }
    setLoading(false);
  };

  const toggleObjective = (key: string) => {
    setCompletedObjectives(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      localStorage.setItem('ecohome_completed_objectives', JSON.stringify([...next]));
      return next;
    });
  };

  const totalObjectives = plan?.weeks.reduce((s, w) => s + w.objectives.length, 0) || 0;
  const completedCount = completedObjectives.size;
  const progressPercent = totalObjectives > 0 ? (completedCount / totalObjectives) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 gradient-primary rounded-2xl">
            <BrainCircuit className="h-8 w-8 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-3xl font-display font-bold">Plan d'Action IA</h1>
            <p className="text-muted-foreground">Programme d'économies personnalisé sur 3 mois</p>
          </div>
        </div>
        <Button onClick={generatePlan} disabled={loading} className="gradient-primary border-0">
          {loading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Génération IA...</> : <><RefreshCw className="h-4 w-4 mr-2" />{plan ? 'Régénérer' : 'Générer mon plan'}</>}
        </Button>
      </div>

      {!plan && !loading && (
        <Card className="glass-card">
          <CardContent className="py-16 text-center">
            <BrainCircuit className="h-16 w-16 mx-auto mb-4 text-primary opacity-50" />
            <h3 className="text-xl font-display font-bold mb-2">Générez votre plan personnalisé</h3>
            <p className="text-muted-foreground max-w-md mx-auto mb-6">
              L'IA analyse votre logement, vos consommations et vos habitudes pour créer un programme d'économies progressif sur 12 semaines.
            </p>
            <Button onClick={generatePlan} disabled={loading} size="lg" className="gradient-primary border-0">
              <BrainCircuit className="h-5 w-5 mr-2" />Lancer l'analyse IA
            </Button>
          </CardContent>
        </Card>
      )}

      {loading && (
        <Card className="glass-card">
          <CardContent className="py-16 text-center">
            <Loader2 className="h-12 w-12 mx-auto mb-4 animate-spin text-primary" />
            <p className="text-lg font-medium">L'IA analyse votre profil...</p>
            <p className="text-muted-foreground text-sm mt-1">Génération du plan d'action personnalisé en cours</p>
          </CardContent>
        </Card>
      )}

      {plan && !loading && (
        <>
          {/* Summary */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="glass-card border-2 border-primary/20">
              <CardContent className="p-6">
                <h2 className="text-xl font-display font-bold mb-2">{plan.plan_title}</h2>
                <p className="text-muted-foreground mb-4">{plan.summary}</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center p-3 rounded-xl bg-eco/10">
                    <TrendingDown className="h-6 w-6 mx-auto text-eco mb-1" />
                    <p className="text-2xl font-display font-bold text-eco">{plan.estimated_total_savings}€</p>
                    <p className="text-xs text-muted-foreground">Économies estimées</p>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-primary/10">
                    <Leaf className="h-6 w-6 mx-auto text-primary mb-1" />
                    <p className="text-2xl font-display font-bold text-primary">{plan.estimated_co2_reduction || '~50'}kg</p>
                    <p className="text-xs text-muted-foreground">CO₂ évité</p>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-muted">
                    <Target className="h-6 w-6 mx-auto text-foreground mb-1" />
                    <p className="text-2xl font-display font-bold">{totalObjectives}</p>
                    <p className="text-xs text-muted-foreground">Objectifs</p>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-muted">
                    <CheckCircle2 className="h-6 w-6 mx-auto text-eco mb-1" />
                    <p className="text-2xl font-display font-bold text-eco">{completedCount}</p>
                    <p className="text-xs text-muted-foreground">Complétés</p>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="flex justify-between text-sm mb-1">
                    <span>Progression globale</span>
                    <span className="font-medium">{Math.round(progressPercent)}%</span>
                  </div>
                  <Progress value={progressPercent} className="h-3" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Monthly Milestones */}
          {plan.monthly_milestones && plan.monthly_milestones.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {plan.monthly_milestones.map((m, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                  <Card className="glass-card h-full">
                    <CardContent className="p-4">
                      <Badge variant="secondary" className="mb-2">Mois {m.month}</Badge>
                      <p className="text-lg font-display font-bold text-eco">{m.target_savings}€ économisés</p>
                      <p className="text-sm text-muted-foreground mt-1">{m.key_achievement}</p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}

          {/* Weekly Plan */}
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="font-display">Programme semaine par semaine</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion type="single" collapsible className="space-y-2">
                {plan.weeks.map((week) => {
                  const weekCompleted = week.objectives.filter((_, oi) => completedObjectives.has(`${week.week_number}-${oi}`)).length;
                  const weekProgress = week.objectives.length > 0 ? (weekCompleted / week.objectives.length) * 100 : 0;

                  return (
                    <AccordionItem key={week.week_number} value={`week-${week.week_number}`} className="border rounded-xl px-4">
                      <AccordionTrigger className="hover:no-underline">
                        <div className="flex items-center gap-3 flex-1 text-left">
                          <div className={`h-10 w-10 rounded-xl flex items-center justify-center text-sm font-bold ${weekProgress === 100 ? 'bg-eco text-white' : 'bg-muted'}`}>
                            S{week.week_number}
                          </div>
                          <div className="flex-1">
                            <p className="font-medium">{week.theme}</p>
                            <p className="text-xs text-muted-foreground">{weekCompleted}/{week.objectives.length} objectifs · {week.weekly_target_euros}€ visés</p>
                          </div>
                          <Progress value={weekProgress} className="w-20 h-2" />
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-3 pt-2">
                          {week.objectives.map((obj, oi) => {
                            const key = `${week.week_number}-${oi}`;
                            const done = completedObjectives.has(key);
                            const Icon = categoryIcons[obj.category] || Target;
                            const color = categoryColors[obj.category] || 'text-foreground';

                            return (
                              <div key={oi} onClick={() => toggleObjective(key)}
                                className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-all ${done ? 'bg-eco/5 border-eco/30' : 'hover:bg-muted/50'}`}>
                                <div className={`mt-0.5 h-5 w-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${done ? 'bg-eco border-eco' : 'border-muted-foreground/30'}`}>
                                  {done && <CheckCircle2 className="h-3 w-3 text-white" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <Icon className={`h-4 w-4 ${color} flex-shrink-0`} />
                                    <span className={`font-medium text-sm ${done ? 'line-through text-muted-foreground' : ''}`}>{obj.title}</span>
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-1">{obj.description}</p>
                                  <div className="flex gap-2 mt-2">
                                    <Badge variant="outline" className="text-xs">{obj.estimated_savings_euros}€/mois</Badge>
                                    <Badge variant="outline" className="text-xs">{obj.difficulty}</Badge>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  );
                })}
              </Accordion>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
