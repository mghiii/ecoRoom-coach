import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowLeft, Award, Zap, Droplets, TrendingUp, Target, Users, Star, Loader2 } from 'lucide-react';
import { ALL_BADGES, getUnlockedBadges, getLevelFromActions, type BadgeStats } from '@/lib/badges';

export default function UserProfile() {
  const { userId } = useParams<{ userId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [badgeStats, setBadgeStats] = useState<BadgeStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userId) loadProfile();
  }, [userId]);

  const loadProfile = async () => {
    if (!userId) return;
    setLoading(true);
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

    const [{ data: p }, { data: actions }, { data: coloc }, { data: colocGroups }, { data: consumptions }] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', userId).single(),
      supabase.from('user_actions').select('*, tips(*)').eq('user_id', userId).eq('completed', true),
      supabase.from('colocation_members').select('id').eq('user_id', userId).limit(1),
      supabase.from('colocation_groups').select('id').eq('created_by', userId).limit(1),
      supabase.from('consumptions').select('id').eq('user_id', userId),
    ]);

    setProfile(p);
    const completed = actions || [];
    const monthlyCompleted = completed.filter((a: any) => a.completed_at && a.completed_at >= monthStart);
    let euros = 0, kwh = 0, water = 0;
    const cats = new Set<string>();
    completed.forEach((a: any) => {
      if (a.tips) {
        euros += a.tips.impact_euros || 0;
        kwh += a.tips.impact_kwh || 0;
        water += a.tips.impact_water_liters || 0;
        cats.add(a.tips.category);
      }
    });

    setBadgeStats({
      completedActions: completed.length,
      euros, kwh, water,
      categories: Array.from(cats),
      hasColoc: (coloc?.length || 0) > 0,
      isColocLeader: (colocGroups?.length || 0) > 0,
      consecutiveDays: 0,
      monthlyActions: monthlyCompleted.length,
      totalConsumptionEntries: consumptions?.length || 0,
      hasAvatar: !!p?.avatar_url,
      hasHousingProfile: false,
    });
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground">Profil introuvable</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4 mr-2" />Retour
        </Button>
      </div>
    );
  }

  const unlockedBadges = badgeStats ? getUnlockedBadges(badgeStats) : [];
  const level = badgeStats ? getLevelFromActions(badgeStats.completedActions) : null;
  const isOwnProfile = user?.id === userId;

  return (
    <div className="space-y-6 w-full">
      <Button variant="ghost" onClick={() => navigate(-1)} className="mb-2">
        <ArrowLeft className="h-4 w-4 mr-2" />Retour
      </Button>

      {/* Profile Header */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="glass-card overflow-hidden">
          <div className="h-32 gradient-primary relative">
            {level && (
              <div className="absolute bottom-3 right-4 flex items-center gap-1.5 bg-background/20 backdrop-blur-sm px-3 py-1.5 rounded-full">
                {Array.from({ length: Math.min(level.stars, 6) }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                ))}
                <span className="text-sm font-medium text-primary-foreground ml-1">{level.name}</span>
              </div>
            )}
          </div>
          <CardContent className="relative -mt-16 pt-0">
            <div className="flex items-end gap-5">
              <Avatar className="h-28 w-28 border-4 border-background shadow-lg rounded-2xl">
                <AvatarImage src={profile.avatar_url || ''} className="object-cover rounded-2xl" />
                <AvatarFallback className="text-4xl font-bold gradient-primary text-primary-foreground rounded-2xl">
                  {(profile.full_name || '?')[0]?.toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="pb-2 flex-1">
                <h1 className="text-2xl font-display font-bold">{profile.full_name || 'Utilisateur'}</h1>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  {isOwnProfile && <Badge variant="secondary">Vous</Badge>}
                  <Badge variant="secondary">{level?.emoji} {level?.name}</Badge>
                  <Badge variant="secondary" className="bg-eco/10 text-eco border-eco/20">
                    <Award className="h-3 w-3 mr-1" />{unlockedBadges.length} badges
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Target, label: 'Actions', value: badgeStats?.completedActions || 0, color: 'text-primary' },
          { icon: TrendingUp, label: 'Économies', value: `${badgeStats?.euros || 0}€`, color: 'text-eco' },
          { icon: Zap, label: 'Énergie', value: `${badgeStats?.kwh || 0} kWh`, color: 'text-primary' },
          { icon: Droplets, label: 'Eau', value: `${badgeStats?.water || 0}L`, color: 'text-info' },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="glass-card">
              <CardContent className="pt-4 text-center">
                <stat.icon className={`h-6 w-6 mx-auto mb-2 ${stat.color}`} />
                <p className="text-2xl font-display font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Level Progress */}
      {level && badgeStats && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="glass-card">
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">{level.emoji} {level.name}</span>
                <span className="text-sm text-muted-foreground">{badgeStats.completedActions} / {level.next} actions</span>
              </div>
              <Progress value={(badgeStats.completedActions / level.next) * 100} className="h-2.5" />
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Badges */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <div className="p-2 bg-eco/10 rounded-xl"><Award className="h-5 w-5 text-eco" /></div>
              Badges ({unlockedBadges.length}/{ALL_BADGES.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {ALL_BADGES.map(b => {
                const unlocked = unlockedBadges.some(u => u.id === b.id);
                return (
                  <div key={b.id} className={`p-3 rounded-xl text-center border-2 transition-all ${unlocked ? 'border-eco/40 bg-eco/5' : 'border-border opacity-30 grayscale'}`}>
                    <p className="text-2xl mb-1">{b.emoji}</p>
                    <p className="text-xs font-semibold">{b.name}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{b.desc}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
