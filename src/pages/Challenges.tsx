import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Flame, Calendar, Target, CheckCircle, Trophy, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const CHALLENGES = [
  { id: 'week_no_bath', title: 'Semaine sans bain', desc: 'Prenez uniquement des douches pendant 7 jours', duration: 7, category: 'eau', impact: '120L d\'eau/semaine', icon: '🚿' },
  { id: 'unplug_week', title: 'Défi Débranchage', desc: 'Débranchez tous vos appareils en veille pendant 7 jours', duration: 7, category: 'electricite', impact: '2€/semaine', icon: '🔌' },
  { id: 'eco_cooking', title: 'Cuisine Éco', desc: 'Utilisez des couvercles et optimisez la cuisson pendant 5 jours', duration: 5, category: 'electricite', impact: '15% de gaz/élec', icon: '🍳' },
  { id: 'cold_wash', title: 'Lavage à froid', desc: 'Lavez votre linge à 30°C maximum pendant 2 semaines', duration: 14, category: 'electricite', impact: '40% d\'énergie', icon: '👕' },
  { id: 'zero_waste_day', title: 'Zéro Gaspillage', desc: 'Aucun gaspillage alimentaire pendant 3 jours', duration: 3, category: 'menage', impact: '30€/mois', icon: '♻️' },
  { id: 'thermostat_challenge', title: 'Défi Thermostat', desc: 'Baissez votre chauffage de 1°C pendant 10 jours', duration: 10, category: 'chauffage', impact: '7% de chauffage', icon: '🌡️' },
  { id: 'lights_off', title: 'Lumières Off', desc: 'Éteignez toutes les lumières en quittant une pièce pendant 5 jours', duration: 5, category: 'electricite', impact: '10% d\'élec', icon: '💡' },
  { id: 'short_shower', title: 'Douche Express', desc: 'Douches de 5 min maximum pendant 7 jours', duration: 7, category: 'eau', impact: '50L d\'eau/jour', icon: '⏱️' },
];

type ChallengeRecord = {
  id: string;
  challenge_id: string;
  progress: number;
  completed: boolean;
  started_at: string;
};

export default function Challenges() {
  const { user } = useAuth();
  const [records, setRecords] = useState<Record<string, ChallengeRecord>>({});
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadChallenges = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('user_challenges')
      .select('*')
      .eq('user_id', user.id);
    const map: Record<string, ChallengeRecord> = {};
    (data || []).forEach((r: any) => { map[r.challenge_id] = r; });
    setRecords(map);
    setLoading(false);
  };

  useEffect(() => { loadChallenges(); }, [user]);

  const startChallenge = async (id: string) => {
    if (!user) return;
    setActionLoading(id);
    const { error } = await supabase.from('user_challenges').insert({
      user_id: user.id,
      challenge_id: id,
      progress: 0,
    });
    if (error) { toast.error(error.message); setActionLoading(null); return; }
    toast.success('Défi accepté ! 🔥');
    await loadChallenges();
    setActionLoading(null);
  };

  const incrementProgress = async (challengeId: string, duration: number) => {
    const rec = records[challengeId];
    if (!rec) return;
    setActionLoading(challengeId);
    const newProgress = Math.min(rec.progress + 1, duration);
    const completed = newProgress >= duration;
    const { error } = await supabase.from('user_challenges').update({
      progress: newProgress,
      completed,
      completed_at: completed ? new Date().toISOString() : null,
    }).eq('id', rec.id);
    if (error) { toast.error(error.message); setActionLoading(null); return; }
    if (completed) toast.success('Défi complété ! 🎉🏆');
    else toast.success(`Jour ${newProgress}/${duration} ✓`);
    await loadChallenges();
    setActionLoading(null);
  };

  const completedCount = Object.values(records).filter(r => r.completed).length;
  const activeCount = Object.values(records).filter(r => !r.completed).length;
  const catColors: Record<string, string> = { chauffage: 'bg-destructive/10 text-destructive', eau: 'bg-info/10 text-info', electricite: 'bg-warning/10 text-warning', menage: 'bg-eco/10 text-eco' };

  if (loading) return <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-3 gradient-primary rounded-2xl">
          <Flame className="h-8 w-8 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-display font-bold">Défis Éco 🔥</h1>
          <p className="text-muted-foreground">Relevez des défis pour maximiser votre impact écologique</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'En cours', value: activeCount, icon: '⚡', color: 'bg-primary/10 border-primary/20' },
          { label: 'Complétés', value: completedCount, icon: '🏆', color: 'bg-eco/10 border-eco/20' },
          { label: 'Total', value: CHALLENGES.length, icon: '🎯', color: 'bg-muted border-border' },
        ].map(s => (
          <Card key={s.label} className={`${s.color} border`}>
            <CardContent className="py-4 text-center">
              <p className="text-2xl mb-1">{s.icon}</p>
              <p className="text-2xl font-display font-bold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {CHALLENGES.map((c, i) => {
          const rec = records[c.id];
          const completed = rec?.completed;
          const isLoading = actionLoading === c.id;
          return (
            <motion.div key={c.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className={`glass-card transition-all h-full ${completed ? 'border-eco/50 bg-eco/5' : rec ? 'border-primary/30' : ''}`}>
                <CardContent className="p-5">
                  <div className="flex items-start gap-4">
                    <div className="text-3xl mt-1">{c.icon}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-display font-semibold">{c.title}</h3>
                        <Badge variant="secondary" className={catColors[c.category]}>{c.category}</Badge>
                        {completed && <Badge className="bg-eco text-eco-foreground"><Trophy className="h-3 w-3 mr-1" />Complété</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground">{c.desc}</p>
                      <div className="flex items-center gap-4 mt-2 text-xs">
                        <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{c.duration} jours</span>
                        <span className="flex items-center gap-1 text-eco font-medium"><Target className="h-3 w-3" />{c.impact}</span>
                      </div>
                      {rec && (
                        <div className="mt-3">
                          <div className="flex items-center gap-2 mb-1">
                            <Progress value={(rec.progress / c.duration) * 100} className="flex-1 h-2.5" />
                            <span className="text-xs font-bold">{rec.progress}/{c.duration}</span>
                          </div>
                          {!completed && (
                            <Button size="sm" variant="outline" onClick={() => incrementProgress(c.id, c.duration)} disabled={isLoading} className="mt-1">
                              {isLoading ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <CheckCircle className="h-3 w-3 mr-1" />}
                              Jour fait !
                            </Button>
                          )}
                        </div>
                      )}
                      {!rec && (
                        <Button size="sm" className="mt-3 gradient-primary text-primary-foreground" onClick={() => startChallenge(c.id)} disabled={isLoading}>
                          {isLoading ? <Loader2 className="h-3 w-3 mr-1 animate-spin" /> : <Flame className="h-3 w-3 mr-1" />}
                          Relever le défi
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
