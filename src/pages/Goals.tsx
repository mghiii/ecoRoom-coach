import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Target, Plus, CheckCircle2, Zap, Droplets, Flame, Trash2, Sparkles, Loader2, Lightbulb } from 'lucide-react';
import { toast } from 'sonner';

type Goal = {
  id: string;
  title: string;
  target_value: number;
  current_value: number;
  unit: string;
  category: string;
  deadline: string | null;
  completed: boolean;
  created_at: string;
};

const categoryIcons: Record<string, any> = {
  energy: Zap,
  water: Droplets,
  heating: Flame,
  general: Target,
};

const categoryColors: Record<string, string> = {
  energy: 'text-primary',
  water: 'text-info',
  heating: 'text-destructive',
  general: 'text-accent',
};

export default function Goals() {
  const { user } = useAuth();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newGoal, setNewGoal] = useState({ title: '', target_value: '', unit: '€', category: 'energy', deadline: '' });
  const [aiTips, setAiTips] = useState<Record<string, string[]>>({});
  const [aiLoading, setAiLoading] = useState<string | null>(null);
  const [housing, setHousing] = useState<any>(null);

  useEffect(() => {
    if (user) {
      loadGoals();
      supabase.from('housing_profiles').select('*').eq('user_id', user.id).maybeSingle().then(({ data }) => setHousing(data));
    }
  }, [user]);

  const loadGoals = async () => {
    const { data } = await supabase
      .from('user_goals')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false });
    setGoals((data as Goal[]) || []);
    setLoading(false);
  };

  const addGoal = async () => {
    if (!newGoal.title || !newGoal.target_value) { toast.error('Remplissez tous les champs'); return; }
    await supabase.from('user_goals').insert({
      user_id: user!.id,
      title: newGoal.title,
      target_value: parseFloat(newGoal.target_value),
      unit: newGoal.unit,
      category: newGoal.category,
      deadline: newGoal.deadline || null,
    });
    toast.success('Objectif créé !');
    setShowAdd(false);
    setNewGoal({ title: '', target_value: '', unit: '€', category: 'energy', deadline: '' });
    loadGoals();
  };

  const updateProgress = async (goal: Goal, value: number) => {
    const completed = value >= goal.target_value;
    await supabase.from('user_goals').update({ current_value: value, completed }).eq('id', goal.id);
    if (completed) toast.success(`🎉 Objectif "${goal.title}" atteint !`);
    loadGoals();
  };

  const deleteGoal = async (id: string) => {
    await supabase.from('user_goals').delete().eq('id', id);
    toast.success('Objectif supprimé');
    loadGoals();
  };

  const getAiAdvice = async (goal: Goal) => {
    setAiLoading(goal.id);
    try {
      const { data, error } = await supabase.functions.invoke('ai-goal-advice', {
        body: { goal, housing },
      });
      if (error) throw error;
      if (data?.tips) {
        setAiTips(prev => ({ ...prev, [goal.id]: data.tips }));
      }
    } catch (e) {
      console.error('AI advice error:', e);
      toast.error('Erreur lors de la génération des conseils IA');
    }
    setAiLoading(null);
  };

  const activeGoals = goals.filter(g => !g.completed);
  const completedGoals = goals.filter(g => g.completed);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 gradient-primary rounded-2xl">
            <Target className="h-8 w-8 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-3xl font-display font-bold">Objectifs 🎯</h1>
            <p className="text-muted-foreground">Définissez et suivez vos objectifs d'économies</p>
          </div>
        </div>
        <Button onClick={() => setShowAdd(true)} className="gradient-primary text-primary-foreground">
          <Plus className="h-4 w-4 mr-2" />Nouvel objectif
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <Card className="glass-card">
          <CardContent className="pt-4 text-center">
            <p className="text-3xl font-display font-bold text-primary">{activeGoals.length}</p>
            <p className="text-sm text-muted-foreground">En cours</p>
          </CardContent>
        </Card>
        <Card className="glass-card">
          <CardContent className="pt-4 text-center">
            <p className="text-3xl font-display font-bold text-accent">{completedGoals.length}</p>
            <p className="text-sm text-muted-foreground">Complétés</p>
          </CardContent>
        </Card>
        <Card className="glass-card col-span-2 md:col-span-1">
          <CardContent className="pt-4 text-center">
            <p className="text-3xl font-display font-bold gradient-text">{goals.length > 0 ? Math.round((completedGoals.length / goals.length) * 100) : 0}%</p>
            <p className="text-sm text-muted-foreground">Taux de réussite</p>
          </CardContent>
        </Card>
      </div>

      {/* Active Goals */}
      <div className="space-y-3">
        <h2 className="text-lg font-display font-semibold">Objectifs en cours</h2>
        {loading ? (
          <p className="text-muted-foreground">Chargement...</p>
        ) : activeGoals.length === 0 ? (
          <Card className="glass-card">
            <CardContent className="text-center py-12 space-y-3">
              <Target className="h-12 w-12 text-muted-foreground/40 mx-auto" />
              <p className="text-muted-foreground">Aucun objectif en cours</p>
              <Button variant="outline" onClick={() => setShowAdd(true)}>Créer mon premier objectif</Button>
            </CardContent>
          </Card>
        ) : (
          <AnimatePresence>
            {activeGoals.map((goal, i) => {
              const Icon = categoryIcons[goal.category] || Target;
              const progress = Math.min((goal.current_value / goal.target_value) * 100, 100);
              return (
                <motion.div key={goal.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                  <Card className="glass-card">
                    <CardContent className="pt-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-muted rounded-xl">
                            <Icon className={`h-5 w-5 ${categoryColors[goal.category]}`} />
                          </div>
                          <div>
                            <p className="font-medium">{goal.title}</p>
                            {goal.deadline && <p className="text-xs text-muted-foreground">Échéance: {new Date(goal.deadline).toLocaleDateString('fr-FR')}</p>}
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => deleteGoal(goal.id)} className="text-muted-foreground hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>{goal.current_value} / {goal.target_value} {goal.unit}</span>
                          <span className="font-medium">{Math.round(progress)}%</span>
                        </div>
                        <Progress value={progress} className="h-2" />
                      </div>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          placeholder="Mettre à jour..."
                          className="flex-1"
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              const val = parseFloat((e.target as HTMLInputElement).value);
                              if (!isNaN(val)) { updateProgress(goal, val); (e.target as HTMLInputElement).value = ''; }
                            }
                          }}
                        />
                        <Badge variant="secondary">{goal.category}</Badge>
                        <Button variant="outline" size="sm" onClick={() => getAiAdvice(goal)} disabled={aiLoading === goal.id}>
                          {aiLoading === goal.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                        </Button>
                      </div>
                      {/* AI Tips */}
                      {aiTips[goal.id] && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-2 p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-2">
                          <p className="text-xs font-semibold flex items-center gap-1.5"><Lightbulb className="h-3.5 w-3.5 text-primary" /> Conseils IA</p>
                          {aiTips[goal.id].map((tip, j) => (
                            <p key={j} className="text-xs text-muted-foreground pl-5">• {tip}</p>
                          ))}
                        </motion.div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>

      {/* Completed Goals */}
      {completedGoals.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-display font-semibold flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-accent" /> Objectifs atteints
          </h2>
          {completedGoals.map(goal => {
            const Icon = categoryIcons[goal.category] || Target;
            return (
              <Card key={goal.id} className="glass-card opacity-80">
                <CardContent className="flex items-center gap-4 py-3">
                  <Icon className={`h-5 w-5 ${categoryColors[goal.category]}`} />
                  <p className="font-medium flex-1 line-through">{goal.title}</p>
                  <Badge className="bg-accent/20 text-accent">✓ {goal.target_value} {goal.unit}</Badge>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Goal Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nouvel objectif</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Titre</Label>
              <Input value={newGoal.title} onChange={e => setNewGoal(g => ({ ...g, title: e.target.value }))} placeholder="Ex: Réduire ma facture de 20€" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Objectif</Label>
                <Input type="number" value={newGoal.target_value} onChange={e => setNewGoal(g => ({ ...g, target_value: e.target.value }))} placeholder="100" />
              </div>
              <div>
                <Label>Unité</Label>
                <Select value={newGoal.unit} onValueChange={v => setNewGoal(g => ({ ...g, unit: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="€">€</SelectItem>
                    <SelectItem value="kWh">kWh</SelectItem>
                    <SelectItem value="L">Litres</SelectItem>
                    <SelectItem value="%">%</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Catégorie</Label>
                <Select value={newGoal.category} onValueChange={v => setNewGoal(g => ({ ...g, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="energy">Énergie</SelectItem>
                    <SelectItem value="water">Eau</SelectItem>
                    <SelectItem value="heating">Chauffage</SelectItem>
                    <SelectItem value="general">Général</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Échéance (optionnel)</Label>
                <Input type="date" value={newGoal.deadline} onChange={e => setNewGoal(g => ({ ...g, deadline: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Annuler</Button>
            <Button onClick={addGoal} className="gradient-primary text-primary-foreground">Créer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
