import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Zap, Droplets, TrendingDown, ChevronRight, Trophy, Target, Bot, Flame, BarChart3, Users, Sparkles, Lightbulb, Loader2, Tag, Award, Medal } from 'lucide-react';
import ecoLogo from '@/assets/ecohome-logo.png';
import { ALL_BADGES, getUnlockedBadges, getLevelFromActions, type BadgeStats } from '@/lib/badges';

export default function UserDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [housing, setHousing] = useState<any>(undefined);
  const [stats, setStats] = useState({ total: 0, completed: 0, euros: 0, kwh: 0, water: 0 });
  const [badgeStats, setBadgeStats] = useState<BadgeStats | null>(null);
  const [aiTips, setAiTips] = useState<any[]>([]);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const now = new Date();
      const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

      const [{ data: p }, { data: h }, { data: actions }, { data: tips }, { data: coloc }, { data: colocGroups }, { data: cons }] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', user.id).single(),
        supabase.from('housing_profiles').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('user_actions').select('*, tips(*)').eq('user_id', user.id),
        supabase.from('tips').select('*').limit(10),
        supabase.from('colocation_members').select('id').eq('user_id', user.id).limit(1),
        supabase.from('colocation_groups').select('id').eq('created_by', user.id).limit(1),
        supabase.from('consumptions').select('id').eq('user_id', user.id),
      ]);
      setProfile(p);
      setHousing(h);
      const completedActions = actions?.filter((a: any) => a.completed) || [];
      const monthlyCompleted = completedActions.filter((a: any) => a.completed_at && a.completed_at >= monthStart);
      let euros = 0, kwh = 0, water = 0;
      const cats: Set<string> = new Set();
      completedActions.forEach((a: any) => {
        if (a.tips) {
          euros += a.tips.impact_euros || 0;
          kwh += a.tips.impact_kwh || 0;
          water += a.tips.impact_water_liters || 0;
          cats.add(a.tips.category);
        }
      });
      setStats({ total: tips?.length || 0, completed: completedActions.length, euros, kwh, water });
      setBadgeStats({
        completedActions: completedActions.length,
        euros, kwh, water,
        categories: Array.from(cats),
        hasColoc: (coloc?.length || 0) > 0,
        isColocLeader: (colocGroups?.length || 0) > 0,
        consecutiveDays: 0,
        monthlyActions: monthlyCompleted.length,
        totalConsumptionEntries: cons?.length || 0,
        hasAvatar: !!p?.avatar_url,
        hasHousingProfile: !!h?.onboarding_completed,
      });

      if (h && h.onboarding_completed) loadOrGenerateAiTips(h);
    };
    load();
  }, [user]);

  const loadOrGenerateAiTips = async (h: any) => {
    if (!user) return;
    const cacheKey = `ai_tips_${user.id}`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      try {
        const { tips, timestamp } = JSON.parse(cached);
        if (Date.now() - timestamp < 24 * 60 * 60 * 1000 && tips?.length > 0) { setAiTips(tips); return; }
      } catch {}
    }
    setAiLoading(true);
    try {
      const { data: consumptions } = await supabase.from('consumptions').select('*').eq('user_id', user!.id).order('period_year', { ascending: false }).limit(12);
      const { data: insights } = await supabase.functions.invoke('ai-energy-insights', {
        body: { housing: h, consumptions: consumptions || [], type: 'weekly_tips' },
      });
      if (insights?.tips) {
        setAiTips(insights.tips);
        localStorage.setItem(cacheKey, JSON.stringify({ tips: insights.tips, timestamp: Date.now() }));
      }
    } catch (err) { console.error('AI tips error:', err); }
    setAiLoading(false);
  };

  useEffect(() => {
    if (housing === undefined) return;
    if (housing === null || !housing.onboarding_completed) navigate('/onboarding');
  }, [housing, navigate]);

  const progress = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;
  const level = getLevelFromActions(stats.completed);
  const unlockedBadges = badgeStats ? getUnlockedBadges(badgeStats) : [];

  const quickLinks = [
    { icon: Target, title: 'Mes éco-gestes', desc: 'Checklist personnalisée', url: '/actions', color: 'bg-primary/10', iconColor: 'text-primary' },
        { icon: Trophy, title: 'Éco-Score', desc: 'Badges et progression', url: '/eco-score', color: 'bg-primary/10', iconColor: 'text-primary' },
    { icon: Flame, title: 'Défis Éco', desc: 'Relevez des challenges', url: '/challenges', color: 'bg-warning/10', iconColor: 'text-warning' },
    { icon: BarChart3, title: 'Consommation', desc: 'Suivre mes factures', url: '/consumption', color: 'bg-info/10', iconColor: 'text-info' },
        { icon: Bot, title: 'Coach IA', desc: 'Poser une question', url: '/ai-chat', color: 'bg-primary/10', iconColor: 'text-primary' },
    { icon: Medal, title: 'Classement', desc: 'Top économiseurs', url: '/leaderboard', color: 'bg-warning/10', iconColor: 'text-warning' },
    { icon: Users, title: 'Colocation', desc: 'Groupe partagé', url: '/colocation', color: 'bg-primary/10', iconColor: 'text-primary' },
  ];

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4">
        {profile?.avatar_url ? (
          <img src={profile.avatar_url} alt="" className="h-12 w-12 rounded-xl object-cover hidden md:block" />
        ) : (
          <img src={ecoLogo} alt="EcoHome" className="h-12 w-12 rounded-xl hidden md:block" />
        )}
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold">Bonjour {profile?.full_name || 'là'} 👋</h1>
          <p className="text-muted-foreground mt-1 text-sm md:text-base">Votre tableau de bord éco-responsable</p>
        </div>
      </motion.div>

      {/* Level + Badges summary */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="bg-gradient-to-r from-primary/10 via-primary/5 to-accent/5 border-primary/20 rounded-2xl">
          <CardContent className="p-4 md:p-6">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <Trophy className="h-7 w-7 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Votre niveau</p>
                  <p className="text-lg font-display font-bold">{level.emoji} {level.name}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-2xl font-display font-bold text-primary">{stats.completed}</p>
                <p className="text-xs text-muted-foreground">actions</p>
              </div>
            </div>
            <Progress value={progress} className="h-2.5" />
            <div className="flex items-center justify-between mt-2">
              <p className="text-xs text-muted-foreground">{progress}% — Prochain: {level.next} actions</p>
              <div className="flex items-center gap-1">
                <Award className="h-3.5 w-3.5 text-primary" />
                <span className="text-xs font-medium text-primary">{unlockedBadges.length} badges</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Recent badges */}
      {unlockedBadges.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="card-soft">
            <CardHeader className="pb-2">
                <CardTitle className="font-display text-base flex items-center gap-2">
                <Award className="h-5 w-5 text-primary" /> Mes Récompenses
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 flex-wrap">
                {unlockedBadges.slice(0, 6).map(b => (
                  <div key={b.id} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20">
                    <span className="text-lg">{b.emoji}</span>
                    <span className="text-xs font-medium">{b.name}</span>
                  </div>
                ))}
                {unlockedBadges.length > 6 && (
                  <Button variant="ghost" size="sm" className="text-xs text-primary" onClick={() => navigate('/eco-score')}>
                    +{unlockedBadges.length - 6} autres
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { icon: TrendingDown, label: 'Économies', value: `${stats.euros}€`, color: 'text-primary', bg: 'bg-primary/10' },
          { icon: Zap, label: 'Énergie', value: `${stats.kwh}kWh`, color: 'text-warning', bg: 'bg-warning/10' },
          { icon: Droplets, label: 'Eau', value: `${Math.round(stats.water / 1000)}m³`, color: 'text-info', bg: 'bg-info/10' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <Card className="card-soft">
              <CardContent className="p-3 md:p-4 flex flex-col items-center text-center">
                <div className={`p-2 rounded-xl ${s.bg} mb-2`}><s.icon className={`h-5 w-5 ${s.color}`} /></div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="text-lg font-display font-bold">{s.value}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* AI Weekly Tips */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="card-soft border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Conseils IA personnalisés
              {aiLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {aiTips.length > 0 ? (
              <div className="space-y-3">
                {aiTips.map((tip, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.1 }}
                    className="flex items-start gap-3 p-3 rounded-xl bg-primary/5 border border-primary/10">
                    <Lightbulb className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-sm">{tip.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{tip.description}</p>
                      {tip.savings && <Badge variant="secondary" className="mt-1 text-xs bg-primary/10 text-primary">{tip.savings}</Badge>}
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : !aiLoading ? (
              <p className="text-sm text-muted-foreground text-center py-4">Complétez l'onboarding pour des conseils personnalisés</p>
            ) : null}
          </CardContent>
        </Card>
      </motion.div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {quickLinks.map((link, i) => (
          <motion.div key={link.title} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.05 }}>
            <Card className="card-soft hover:border-primary/30 transition-all cursor-pointer group" onClick={() => navigate(link.url)}>
              <CardContent className="p-4 flex flex-col items-center text-center gap-2">
                <div className={`p-3 rounded-xl ${link.color} group-hover:scale-110 transition-transform`}>
                  <link.icon className={`h-5 w-5 ${link.iconColor}`} />
                </div>
                <p className="font-display font-semibold text-sm">{link.title}</p>
                <p className="text-xs text-muted-foreground">{link.desc}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
