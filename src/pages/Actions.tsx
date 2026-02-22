import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Check, Search, Flame, Droplets, Zap, Sparkles, Euro, Lightbulb, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';

const catIcons: Record<string, any> = { chauffage: Flame, eau: Droplets, electricite: Zap, menage: Sparkles };
const catColors: Record<string, string> = { chauffage: 'bg-destructive/10 text-destructive', eau: 'bg-info/10 text-info', electricite: 'bg-warning/10 text-warning', menage: 'bg-eco/10 text-eco' };

export default function Actions() {
  const { user } = useAuth();
  const [tips, setTips] = useState<any[]>([]);
  const [userActions, setUserActions] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [{ data: t }, { data: a }] = await Promise.all([
        supabase.from('tips').select('*').order('impact_euros', { ascending: false }),
        supabase.from('user_actions').select('tip_id, completed').eq('user_id', user.id),
      ]);
      setTips(t || []);
      const map: Record<string, boolean> = {};
      a?.forEach((act: any) => { if (act.completed) map[act.tip_id] = true; });
      setUserActions(map);
    };
    load();
  }, [user]);

  const toggleAction = async (tipId: string) => {
    if (!user) return;
    const isCompleted = userActions[tipId];
    if (isCompleted) {
      await supabase.from('user_actions').delete().eq('user_id', user.id).eq('tip_id', tipId);
      setUserActions(prev => { const n = { ...prev }; delete n[tipId]; return n; });
      toast.info('Action retirée');
    } else {
      await supabase.from('user_actions').upsert({ user_id: user.id, tip_id: tipId, completed: true, completed_at: new Date().toISOString() }, { onConflict: 'user_id,tip_id' });
      setUserActions(prev => ({ ...prev, [tipId]: true }));
      toast.success('Bravo ! Action complétée 🎉');
    }
  };

  const filtered = tips.filter(t => {
    if (filter && t.category !== filter) return false;
    if (search && !t.title.toLowerCase().includes(search.toLowerCase()) && !t.tags?.some((tag: string) => tag.toLowerCase().includes(search.toLowerCase()))) return false;
    return true;
  });

  const completedCount = Object.keys(userActions).length;
  const progress = tips.length > 0 ? Math.round((completedCount / tips.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold">Mes Éco-Gestes 🌿</h1>
        <p className="text-muted-foreground mt-1">{completedCount} actions complétées sur {tips.length}</p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            <Progress value={progress} className="flex-1 h-3" />
            <span className="text-sm font-medium">{progress}%</span>
          </div>
        </CardContent>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Rechercher un éco-geste..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
        </div>
        <div className="flex gap-2">
          {['chauffage', 'eau', 'electricite', 'menage'].map(cat => (
            <Button key={cat} variant={filter === cat ? 'default' : 'outline'} size="sm" onClick={() => setFilter(filter === cat ? null : cat)} className="capitalize">
              {cat}
            </Button>
          ))}
        </div>
      </div>

      {/* Tips list */}
      <div className="space-y-3">
        {filtered.map((tip, i) => {
          const Icon = catIcons[tip.category] || Lightbulb;
          const done = userActions[tip.id];
          const isExpanded = expanded === tip.id;
          return (
            <motion.div key={tip.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
              <Card className={`transition-all ${done ? 'border-eco/50 bg-eco/5' : ''}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <button onClick={() => toggleAction(tip.id)}
                      className={`mt-1 flex-shrink-0 h-8 w-8 rounded-full border-2 flex items-center justify-center transition-all ${done ? 'bg-eco border-eco text-accent-foreground' : 'border-border hover:border-primary'}`}>
                      {done && <Check className="h-4 w-4" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className={`font-semibold ${done ? 'line-through text-muted-foreground' : ''}`}>{tip.title}</h3>
                        <Badge variant="secondary" className={catColors[tip.category]}><Icon className="h-3 w-3 mr-1" />{tip.category}</Badge>
                        <Badge variant="outline">{tip.difficulty}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{tip.description}</p>
                      {/* Impact */}
                      <div className="flex gap-4 mt-2 text-xs">
                        {tip.impact_euros > 0 && <span className="text-eco font-medium">💰 {tip.impact_euros}€/an</span>}
                        {tip.impact_kwh > 0 && <span className="text-warning font-medium">⚡ {tip.impact_kwh} kWh/an</span>}
                        {tip.impact_water_liters > 0 && <span className="text-info font-medium">💧 {Math.round(tip.impact_water_liters / 1000)}m³/an</span>}
                      </div>
                      {/* Expandable details */}
                      {isExpanded && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mt-4 space-y-3 border-t pt-3">
                          {tip.why_important && <div><p className="text-xs font-semibold text-primary mb-1">Pourquoi c'est important ?</p><p className="text-sm text-muted-foreground">{tip.why_important}</p></div>}
                          {tip.steps && Array.isArray(tip.steps) && tip.steps.length > 0 && (
                            <div><p className="text-xs font-semibold text-primary mb-1">Étapes :</p>
                              <ol className="text-sm text-muted-foreground list-decimal list-inside space-y-1">
                                {(tip.steps as string[]).map((s: string, i: number) => <li key={i}>{s}</li>)}
                              </ol>
                            </div>
                          )}
                          {tip.frequency && <p className="text-xs"><span className="font-semibold text-primary">Fréquence :</span> {tip.frequency}</p>}
                        </motion.div>
                      )}
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setExpanded(isExpanded ? null : tip.id)}>
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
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
