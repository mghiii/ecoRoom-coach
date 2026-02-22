import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Trophy, Zap, Droplets, TrendingDown, Award } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar } from 'recharts';
import { ALL_BADGES, getUnlockedBadges, getLevelFromActions, type BadgeStats } from '@/lib/badges';

export default function EcoScore() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>({ total: 0, completed: 0, euros: 0, kwh: 0, water: 0, byCategory: {} });
  const [badgeStats, setBadgeStats] = useState<BadgeStats>({ completedActions: 0, euros: 0, kwh: 0, water: 0, categories: [], hasColoc: false, isColocLeader: false, consecutiveDays: 0, monthlyActions: 0, totalConsumptionEntries: 0, hasAvatar: false, hasHousingProfile: false });

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const now = new Date();
      const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

      const [{ data: actions }, { data: tips }, { data: coloc }, { data: colocGroups }, { data: prof }, { data: hp }, { data: cons }] = await Promise.all([
        supabase.from('user_actions').select('*, tips(*)').eq('user_id', user.id),
        supabase.from('tips').select('*'),
        supabase.from('colocation_members').select('id').eq('user_id', user.id).limit(1),
        supabase.from('colocation_groups').select('id').eq('created_by', user.id).limit(1),
        supabase.from('profiles').select('avatar_url').eq('user_id', user.id).single(),
        supabase.from('housing_profiles').select('onboarding_completed').eq('user_id', user.id).maybeSingle(),
        supabase.from('consumptions').select('id').eq('user_id', user.id),
      ]);

      const completed = actions?.filter((a: any) => a.completed) || [];
      const monthlyCompleted = completed.filter((a: any) => a.completed_at && a.completed_at >= monthStart);
      let euros = 0, kwh = 0, water = 0;
      const byCategory: Record<string, number> = {};
      completed.forEach((a: any) => {
        if (a.tips) {
          euros += a.tips.impact_euros || 0;
          kwh += a.tips.impact_kwh || 0;
          water += a.tips.impact_water_liters || 0;
          byCategory[a.tips.category] = (byCategory[a.tips.category] || 0) + 1;
        }
      });
      setStats({ total: tips?.length || 0, completed: completed.length, euros, kwh, water, byCategory });
      setBadgeStats({
        completedActions: completed.length,
        euros, kwh, water,
        categories: Object.keys(byCategory),
        hasColoc: (coloc?.length || 0) > 0,
        isColocLeader: (colocGroups?.length || 0) > 0,
        consecutiveDays: 0,
        monthlyActions: monthlyCompleted.length,
        totalConsumptionEntries: cons?.length || 0,
        hasAvatar: !!prof?.avatar_url,
        hasHousingProfile: !!hp?.onboarding_completed,
      });
    };
    load();
  }, [user]);

  const score = Math.min(100, Math.round((stats.completed / Math.max(stats.total, 1)) * 100));
  const level = getLevelFromActions(stats.completed);
  const unlockedBadges = getUnlockedBadges(badgeStats);

  const pieData = Object.entries(stats.byCategory).map(([name, value]) => ({ name, value }));
  const COLORS = ['hsl(160, 84%, 39%)', 'hsl(221, 83%, 53%)', 'hsl(38, 92%, 50%)', 'hsl(0, 84%, 60%)'];

  const radarData = [
    { subject: 'Chauffage', value: stats.byCategory.chauffage || 0 },
    { subject: 'Eau', value: stats.byCategory.eau || 0 },
    { subject: 'Électricité', value: stats.byCategory.electricite || 0 },
    { subject: 'Ménage', value: stats.byCategory.menage || 0 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold">Mon Éco-Score 🏆</h1>
        <p className="text-muted-foreground mt-1">Suivez votre progression et débloquez des récompenses</p>
      </div>

      {/* Score principal */}
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
        <Card className="bg-gradient-to-br from-primary/10 via-eco/10 to-primary/5 border-primary/20">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="relative">
                <div className="h-32 w-32 rounded-full border-8 border-primary/20 flex items-center justify-center bg-background">
                  <span className="text-4xl font-display font-bold text-primary">{score}</span>
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 bg-eco text-accent-foreground px-3 py-1 rounded-full text-xs font-bold">/100</div>
              </div>
              <div className="text-center md:text-left flex-1">
                <p className="text-sm text-muted-foreground">Votre niveau</p>
                <p className="text-2xl font-display font-bold">{level.emoji} {level.name}</p>
                <Progress value={score} className="mt-3 h-3" />
                <p className="text-xs text-muted-foreground mt-2">{stats.completed} actions sur {stats.total} — Prochain palier: {level.next} actions</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Impact */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { icon: TrendingDown, label: 'Économies', value: `${stats.euros}€/an`, color: 'text-eco', bg: 'bg-eco/10' },
          { icon: Zap, label: 'Énergie', value: `${stats.kwh} kWh/an`, color: 'text-warning', bg: 'bg-warning/10' },
          { icon: Droplets, label: 'Eau', value: `${Math.round(stats.water / 1000)}m³/an`, color: 'text-info', bg: 'bg-info/10' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <Card>
              <CardContent className="p-5 flex items-center gap-4">
                <div className={`p-3 rounded-xl ${s.bg}`}><s.icon className={`h-6 w-6 ${s.color}`} /></div>
                <div>
                  <p className="text-sm text-muted-foreground">{s.label}</p>
                  <p className="text-xl font-display font-bold">{s.value}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="font-display text-base">Répartition par catégorie</CardTitle></CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} innerRadius={50} outerRadius={80} dataKey="value" label={({ name, value }) => `${name} (${value})`}>
                    {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            ) : <p className="text-center text-muted-foreground py-8">Complétez des actions pour voir vos stats</p>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="font-display text-base">Profil éco-responsable</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="hsl(var(--border))" />
                <PolarAngleAxis dataKey="subject" className="text-xs" />
                <Radar dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Badges */}
      <Card>
        <CardHeader>
          <CardTitle className="font-display flex items-center gap-2">
            <Award className="h-5 w-5 text-eco" /> Récompenses ({unlockedBadges.length}/{ALL_BADGES.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {ALL_BADGES.map(b => {
              const unlocked = unlockedBadges.some(u => u.id === b.id);
              return (
                <motion.div key={b.id} whileHover={{ scale: 1.05 }}
                  className={`p-4 rounded-xl text-center border-2 transition-all ${unlocked ? 'border-eco bg-eco/10' : 'border-border opacity-40 grayscale'}`}>
                  <p className="text-3xl mb-1">{b.emoji}</p>
                  <p className="text-xs font-semibold">{b.name}</p>
                  <p className="text-xs text-muted-foreground mt-1">{b.desc}</p>
                  {unlocked && <Badge variant="secondary" className="mt-2 text-xs bg-eco/20 text-eco">Débloqué ✓</Badge>}
                </motion.div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
