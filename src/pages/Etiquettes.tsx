import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Plus, Tag, Loader2, Sparkles, Check, ArrowRight, ArrowLeft, Lightbulb, Flame, Droplets, Zap, Thermometer, Sun, Plug, Leaf, Home, TrendingUp, BarChart3, Calendar, Award } from 'lucide-react';
import { toast } from 'sonner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend } from 'recharts';

const ICON_MAP: Record<string, any> = { home: Home, flame: Flame, droplets: Droplets, zap: Zap, thermometer: Thermometer, sun: Sun, plug: Plug, leaf: Leaf };

type Audit = {
  id: string;
  label: string;
  answers: Record<string, any>;
  ai_recommendations: any[];
  scores: Record<string, number>;
  created_at: string;
};

type Question = {
  key: string;
  label: string;
  icon: string;
  options: string[];
  tip?: string;
  category?: string;
};

export default function Etiquettes() {
  const { user } = useAuth();
  const [audits, setAudits] = useState<Audit[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [housing, setHousing] = useState<any>(null);

  // Audit flow state
  const [questions, setQuestions] = useState<Question[]>([]);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [phase, setPhase] = useState<'questions' | 'results'>('questions');

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const loadData = async () => {
    const [{ data: a }, { data: h }] = await Promise.all([
      supabase.from('housing_audits').select('*').eq('user_id', user!.id).order('created_at', { ascending: false }),
      supabase.from('housing_profiles').select('*').eq('user_id', user!.id).maybeSingle(),
    ]);
    setAudits((a as any[]) || []);
    setHousing(h);
    setLoading(false);
  };

  const startNewAudit = async () => {
    setDialogOpen(true);
    setPhase('questions');
    setStep(0);
    setAnswers({});
    setQuestions([]);
    setRecommendations([]);
    setScores({});
    await fetchQuestions({});
  };

  const fetchQuestions = async (currentAnswers: Record<string, any>) => {
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-audit-questions', {
        body: { housing_profile: housing, past_audits: audits, current_answers: currentAnswers },
      });
      if (error) throw error;
      if (data?.questions) {
        setQuestions(data.questions);
        setStep(0);
      }
      if (data?.recommendations) setRecommendations(data.recommendations);
      if (data?.scores) setScores(data.scores);
    } catch (err) {
      console.error('AI audit error:', err);
      toast.error('Erreur lors de la génération des questions');
    }
    setAiLoading(false);
  };

  const handleSelect = (value: string) => {
    const q = questions[step];
    const newAnswers = { ...answers, [q.key]: value };
    setAnswers(newAnswers);

    setTimeout(() => {
      if (step < questions.length - 1) {
        setStep(s => s + 1);
      } else {
        // All questions answered -> get recommendations
        finishAudit(newAnswers);
      }
    }, 350);
  };

  const finishAudit = async (finalAnswers: Record<string, any>) => {
    setAiLoading(true);
    try {
      // Get final recommendations
      const { data } = await supabase.functions.invoke('ai-audit-questions', {
        body: { housing_profile: housing, past_audits: audits, current_answers: finalAnswers },
      });
      if (data?.recommendations) setRecommendations(data.recommendations);
      if (data?.scores) setScores(data.scores);
    } catch {}
    setAiLoading(false);
    setPhase('results');
  };

  const saveAudit = async () => {
    if (!user) return;
    setSaving(true);
    const auditNum = audits.length + 1;
    const { error } = await supabase.from('housing_audits').insert({
      user_id: user.id,
      label: `Audit #${auditNum}`,
      answers,
      ai_recommendations: recommendations as any,
      scores: scores as any,
    });
    if (error) {
      toast.error('Erreur lors de la sauvegarde');
    } else {
      toast.success('Étiquette enregistrée ! 🏷️');
      setDialogOpen(false);
      loadData();
    }
    setSaving(false);
  };

  // Chart data
  const progressData = audits.slice().reverse().map((a, i) => ({
    name: `#${i + 1}`,
    date: new Date(a.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }),
    global: (a.scores as any)?.global || 0,
    chauffage: (a.scores as any)?.chauffage || 0,
    eau: (a.scores as any)?.eau || 0,
    energie: (a.scores as any)?.energie || 0,
  }));

  const latestScores = audits[0]?.scores as any;
  const radarData = latestScores ? [
    { subject: 'Chauffage', score: latestScores.chauffage || 0 },
    { subject: 'Eau', score: latestScores.eau || 0 },
    { subject: 'Énergie', score: latestScores.energie || 0 },
    { subject: 'Isolation', score: latestScores.isolation || 0 },
    { subject: 'Habitudes', score: latestScores.habitudes || 0 },
  ] : [];

  const q = questions[step];
  const IconComp = q ? (ICON_MAP[q.icon] || Zap) : Zap;

  if (loading) {
    return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold flex items-center gap-3">
            <Tag className="h-7 w-7 text-primary" />
            Étiquettes Énergie
          </h1>
          <p className="text-muted-foreground mt-1">Suivez l'évolution de votre logement avec des audits IA réguliers</p>
        </div>
        <Button onClick={startNewAudit} className="gap-2">
          <Plus className="h-4 w-4" />
          Nouvelle Étiquette
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="glass-card">
          <CardContent className="p-4 text-center">
            <Tag className="h-6 w-6 text-primary mx-auto mb-2" />
            <p className="text-2xl font-display font-bold">{audits.length}</p>
            <p className="text-xs text-muted-foreground">Étiquettes</p>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-4 text-center">
            <Award className="h-6 w-6 text-eco mx-auto mb-2" />
            <p className="text-2xl font-display font-bold">{latestScores?.global || '—'}</p>
            <p className="text-xs text-muted-foreground">Score global</p>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-4 text-center">
            <TrendingUp className="h-6 w-6 text-warning mx-auto mb-2" />
            <p className="text-2xl font-display font-bold">
              {progressData.length >= 2 ? `${progressData[progressData.length - 1].global - progressData[progressData.length - 2].global > 0 ? '+' : ''}${progressData[progressData.length - 1].global - progressData[progressData.length - 2].global}` : '—'}
            </p>
            <p className="text-xs text-muted-foreground">Progression</p>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="p-4 text-center">
            <Calendar className="h-6 w-6 text-info mx-auto mb-2" />
            <p className="text-sm font-display font-bold">
              {audits[0] ? new Date(audits[0].created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' }) : '—'}
            </p>
            <p className="text-xs text-muted-foreground">Dernier audit</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="graphs" className="space-y-4">
        <TabsList>
          <TabsTrigger value="graphs">📊 Graphiques</TabsTrigger>
          <TabsTrigger value="history">📋 Historique</TabsTrigger>
        </TabsList>

        <TabsContent value="graphs" className="space-y-4">
          {progressData.length > 0 ? (
            <>
              {/* Line chart - progression */}
              <Card className="glass-card">
                <CardHeader><CardTitle className="font-display text-base flex items-center gap-2"><BarChart3 className="h-5 w-5 text-primary" />Évolution des scores</CardTitle></CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <LineChart data={progressData}>
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Legend />
                      <Line type="monotone" dataKey="global" stroke="hsl(var(--primary))" strokeWidth={2} name="Global" dot={{ r: 4 }} />
                      <Line type="monotone" dataKey="chauffage" stroke="hsl(15, 80%, 55%)" strokeWidth={1.5} name="Chauffage" />
                      <Line type="monotone" dataKey="eau" stroke="hsl(200, 80%, 55%)" strokeWidth={1.5} name="Eau" />
                      <Line type="monotone" dataKey="energie" stroke="hsl(45, 80%, 55%)" strokeWidth={1.5} name="Énergie" />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Radar chart */}
              {radarData.length > 0 && (
                <Card className="glass-card">
                  <CardHeader><CardTitle className="font-display text-base flex items-center gap-2"><Sparkles className="h-5 w-5 text-eco" />Dernier profil énergétique</CardTitle></CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={280}>
                      <RadarChart data={radarData}>
                        <PolarGrid />
                        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12 }} />
                        <PolarRadiusAxis domain={[0, 100]} />
                        <Radar name="Score" dataKey="score" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card className="glass-card">
              <CardContent className="p-8 text-center">
                <Tag className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                <p className="text-muted-foreground">Créez votre première étiquette pour voir les graphiques</p>
                <Button onClick={startNewAudit} className="mt-4 gap-2"><Plus className="h-4 w-4" />Créer ma première étiquette</Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="history" className="space-y-3">
          {audits.length === 0 ? (
            <Card className="glass-card"><CardContent className="p-8 text-center text-muted-foreground">Aucune étiquette pour le moment</CardContent></Card>
          ) : audits.map((audit, i) => (
            <motion.div key={audit.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="glass-card hover:shadow-lg transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-xl"><Tag className="h-5 w-5 text-primary" /></div>
                      <div>
                        <p className="font-display font-semibold">{audit.label}</p>
                        <p className="text-xs text-muted-foreground">{new Date(audit.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                      </div>
                    </div>
                    <Badge variant="secondary" className="text-lg font-bold">{(audit.scores as any)?.global || '—'}/100</Badge>
                  </div>
                  {/* Recommendations preview */}
                  {(audit.ai_recommendations as any[])?.slice(0, 2).map((rec: any, j: number) => (
                    <div key={j} className="flex items-start gap-2 p-2 rounded-lg bg-eco/5 border border-eco/10 mb-2">
                      <Lightbulb className="h-4 w-4 text-eco mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-sm font-medium">{rec.title}</p>
                        <p className="text-xs text-muted-foreground">{rec.description}</p>
                        {rec.estimated_savings && <Badge variant="outline" className="mt-1 text-xs">{rec.estimated_savings}</Badge>}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </TabsContent>
      </Tabs>

      {/* New Audit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-eco" />
              Nouvelle Étiquette Énergie
            </DialogTitle>
          </DialogHeader>

          {aiLoading && phase === 'questions' && questions.length === 0 ? (
            <div className="text-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">L'IA génère vos questions personnalisées...</p>
            </div>
          ) : phase === 'questions' && q ? (
            <div className="space-y-4">
              <Progress value={((step + 1) / questions.length) * 100} className="h-2" />
              <p className="text-xs text-muted-foreground text-center">Question {step + 1} / {questions.length}</p>

              <AnimatePresence mode="wait">
                <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-primary/10 rounded-xl"><IconComp className="h-5 w-5 text-primary" /></div>
                    <h3 className="text-sm font-display font-semibold">{q.label}</h3>
                  </div>

                  {q.tip && (
                    <div className="flex items-start gap-2 p-3 rounded-lg bg-eco/10 border border-eco/20 mb-4">
                      <Lightbulb className="h-4 w-4 text-eco mt-0.5 flex-shrink-0" />
                      <p className="text-xs text-eco">{q.tip}</p>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    {q.options?.map(opt => {
                      const isSelected = answers[q.key] === opt;
                      return (
                        <button key={opt} onClick={() => handleSelect(opt)}
                          className={`p-3 rounded-xl border-2 text-left transition-all text-sm ${isSelected ? 'border-primary bg-primary/10 text-primary font-medium' : 'border-border hover:border-primary/50 hover:bg-muted'}`}>
                          <div className="flex items-center gap-2">
                            {isSelected && <Check className="h-3 w-3" />}
                            <span>{opt}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex justify-between mt-6">
                    <Button variant="ghost" size="sm" onClick={() => setStep(s => s - 1)} disabled={step === 0}>
                      <ArrowLeft className="h-4 w-4 mr-1" />Précédent
                    </Button>
                    <Button size="sm" onClick={() => { if (step < questions.length - 1) setStep(s => s + 1); else finishAudit(answers); }} disabled={!answers[q.key]}>
                      {step >= questions.length - 1 ? 'Terminer' : 'Suivant'}<ArrowRight className="h-4 w-4 ml-1" />
                    </Button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          ) : phase === 'results' ? (
            <div className="space-y-4">
              {aiLoading ? (
                <div className="text-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-eco mx-auto mb-4" />
                  <p className="text-muted-foreground">Analyse IA en cours...</p>
                </div>
              ) : (
                <>
                  {/* Score */}
                  <div className="text-center p-4 rounded-xl bg-gradient-to-r from-primary/10 to-eco/10">
                    <p className="text-sm text-muted-foreground mb-1">Score global</p>
                    <p className="text-4xl font-display font-bold text-primary">{scores.global || '—'}<span className="text-lg text-muted-foreground">/100</span></p>
                  </div>

                  {/* Category scores */}
                  <div className="grid grid-cols-2 gap-2">
                    {['chauffage', 'eau', 'energie', 'isolation', 'habitudes'].map(cat => (
                      <div key={cat} className="p-3 rounded-lg bg-muted/50 text-center">
                        <p className="text-xs text-muted-foreground capitalize">{cat}</p>
                        <p className="text-lg font-bold">{scores[cat] || '—'}</p>
                      </div>
                    ))}
                  </div>

                  {/* Recommendations */}
                  {recommendations.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm font-display font-semibold flex items-center gap-2"><Lightbulb className="h-4 w-4 text-eco" />Recommandations IA</p>
                      {recommendations.map((rec, i) => (
                        <div key={i} className="p-3 rounded-lg bg-eco/5 border border-eco/10">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium">{rec.title}</p>
                            <Badge variant={rec.priority === 'haute' ? 'destructive' : 'secondary'} className="text-xs">{rec.priority}</Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">{rec.description}</p>
                          {rec.estimated_savings && <p className="text-xs text-eco font-medium mt-1">💰 {rec.estimated_savings}</p>}
                        </div>
                      ))}
                    </div>
                  )}

                  <Button onClick={saveAudit} className="w-full gap-2" disabled={saving}>
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    Enregistrer l'étiquette
                  </Button>
                </>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
