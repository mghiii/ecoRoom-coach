import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, Plus, Copy, LogIn, CheckCircle, Trophy, Crown, LogOut, Loader2, Zap, Droplets, TrendingUp, Target, BarChart3 } from 'lucide-react';
import { toast } from 'sonner';

type MemberData = {
  id: string;
  user_id: string;
  profile_name: string;
  avatar_url: string | null;
  actionCount: number;
  euros: number;
  kwh: number;
  water: number;
};

export default function Colocation() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [group, setGroup] = useState<any>(null);
  const [members, setMembers] = useState<MemberData[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('ranking');

  const loadGroup = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data: membership } = await supabase
        .from('colocation_members')
        .select('group_id')
        .eq('user_id', user.id)
        .limit(1)
        .maybeSingle();

      if (!membership) {
        setGroup(null);
        setLoading(false);
        return;
      }

      const { data: g } = await supabase
        .from('colocation_groups')
        .select('*')
        .eq('id', membership.group_id)
        .single();
      setGroup(g);

      const { data: membersList } = await supabase
        .from('colocation_members')
        .select('*')
        .eq('group_id', membership.group_id);

      const { data: tips } = await supabase.from('tips').select('id, impact_euros, impact_kwh, impact_water_liters');
      const tipMap: Record<string, { euros: number; kwh: number; water: number }> = {};
      (tips || []).forEach(t => { tipMap[t.id] = { euros: t.impact_euros || 0, kwh: t.impact_kwh || 0, water: t.impact_water_liters || 0 }; });

      const enriched: MemberData[] = [];
      for (const member of membersList || []) {
        const [{ data: prof }, { data: actions }] = await Promise.all([
          supabase.from('profiles').select('full_name, avatar_url').eq('user_id', member.user_id).maybeSingle(),
          supabase.from('user_actions').select('tip_id').eq('user_id', member.user_id).eq('completed', true),
        ]);
        let euros = 0, kwh = 0, water = 0;
        (actions || []).forEach((a: any) => {
          const tip = tipMap[a.tip_id];
          if (tip) { euros += tip.euros; kwh += tip.kwh; water += tip.water; }
        });
        enriched.push({
          ...member,
          profile_name: prof?.full_name || t('coloc.member'),
          avatar_url: prof?.avatar_url || null,
          actionCount: actions?.length || 0,
          euros, kwh, water,
        });
      }

      enriched.sort((a, b) => b.actionCount - a.actionCount);
      setMembers(enriched);
    } catch (err) {
      console.error('Error loading group:', err);
    }
    setLoading(false);
  };

  useEffect(() => { loadGroup(); }, [user]);

  const createGroup = async () => {
    if (!user || !groupName.trim()) return;
    const { data, error } = await supabase
      .from('colocation_groups')
      .insert({ name: groupName, created_by: user.id })
      .select()
      .single();
    if (error) { toast.error(t('coloc.error')); return; }
    await supabase.from('colocation_members').insert({ group_id: data.id, user_id: user.id });
    toast.success(t('coloc.groupCreated'));
    setShowCreate(false);
    setGroupName('');
    loadGroup();
  };

  const joinGroup = async () => {
    if (!user || !joinCode.trim()) return;
    const { data: g } = await supabase
      .from('colocation_groups')
      .select('id')
      .eq('invite_code', joinCode.trim())
      .maybeSingle();
    if (!g) { toast.error(t('coloc.invalidCode')); return; }
    const { data: existing } = await supabase
      .from('colocation_members')
      .select('id')
      .eq('group_id', g.id)
      .eq('user_id', user.id)
      .maybeSingle();
    if (existing) { toast.error('Déjà membre de ce groupe'); return; }
    const { error } = await supabase.from('colocation_members').insert({ group_id: g.id, user_id: user.id });
    if (error) { toast.error(error.message); return; }
    toast.success(t('coloc.joined'));
    setShowJoin(false);
    setJoinCode('');
    loadGroup();
  };

  const leaveGroup = async () => {
    if (!user || !group) return;
    await supabase.from('colocation_members').delete().eq('group_id', group.id).eq('user_id', user.id);
    toast.success(t('coloc.leftGroup'));
    setGroup(null);
    setMembers([]);
  };

  const totalActions = members.reduce((s, m) => s + m.actionCount, 0);
  const totalEuros = members.reduce((s, m) => s + m.euros, 0);
  const maxActions = Math.max(...members.map(m => m.actionCount), 1);

  // Colocation challenges
  const challenges = [
    { id: 'collective_20', title: '🎯 20 actions collectives', target: 20, current: totalActions, unit: 'actions' },
    { id: 'save_100', title: '💰 100€ économisés ensemble', target: 100, current: totalEuros, unit: '€' },
    { id: 'all_active', title: '🤝 Tous les membres actifs', target: members.length, current: members.filter(m => m.actionCount > 0).length, unit: 'membres' },
  ];

  // Check for newly completed challenges and send notifications
  useEffect(() => {
    if (!user || !group || members.length === 0) return;
    challenges.forEach(ch => {
      const completed = ch.current >= ch.target;
      const storageKey = `coloc_challenge_notified_${group.id}_${ch.id}`;
      if (completed && !localStorage.getItem(storageKey)) {
        localStorage.setItem(storageKey, 'true');
        // Send notification to all members
        const sendNotifications = async () => {
          for (const m of members) {
            await supabase.from('notifications').insert({
              user_id: m.user_id,
              title: '🏆 Défi collectif complété !',
              message: `Votre colocation "${group.name}" a complété le défi "${ch.title}" ! Bravo à toute l'équipe !`,
              type: 'challenge',
            });
          }
          toast.success(`🏆 Défi "${ch.title}" complété par le groupe !`);
        };
        sendNotifications();
      }
    });
  }, [totalActions, totalEuros, members.length]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-3 gradient-primary rounded-2xl">
            <Users className="h-8 w-8 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-3xl font-display font-bold">{t('coloc.title')}</h1>
            <p className="text-muted-foreground">{t('coloc.subtitle')}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <motion.div whileHover={{ scale: 1.02 }}>
            <Card className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-transparent hover:border-primary/30 h-full" onClick={() => setShowCreate(true)}>
              <CardContent className="p-8 text-center">
                <Plus className="h-12 w-12 text-primary mx-auto mb-4" />
                <p className="font-display font-semibold text-lg">{t('coloc.create')}</p>
                <p className="text-sm text-muted-foreground mt-1">{t('coloc.createDesc')}</p>
              </CardContent>
            </Card>
          </motion.div>
          <motion.div whileHover={{ scale: 1.02 }}>
            <Card className="cursor-pointer hover:shadow-lg transition-shadow border-2 border-transparent hover:border-eco/30 h-full" onClick={() => setShowJoin(true)}>
              <CardContent className="p-8 text-center">
                <LogIn className="h-12 w-12 text-eco mx-auto mb-4" />
                <p className="font-display font-semibold text-lg">{t('coloc.join')}</p>
                <p className="text-sm text-muted-foreground mt-1">{t('coloc.joinDesc')}</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>
        <AnimatePresence>
          {showCreate && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <Card><CardContent className="p-6 space-y-4">
                <Label>{t('coloc.groupName')}</Label>
                <Input value={groupName} onChange={e => setGroupName(e.target.value)} placeholder={t('coloc.groupNamePlaceholder')} />
                <div className="flex gap-2">
                  <Button onClick={createGroup} disabled={!groupName.trim()} className="gradient-primary text-primary-foreground">{t('coloc.createBtn')}</Button>
                  <Button variant="outline" onClick={() => setShowCreate(false)}>{t('coloc.cancel')}</Button>
                </div>
              </CardContent></Card>
            </motion.div>
          )}
          {showJoin && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
              <Card><CardContent className="p-6 space-y-4">
                <Label>{t('coloc.inviteCode')}</Label>
                <Input value={joinCode} onChange={e => setJoinCode(e.target.value)} placeholder={t('coloc.inviteCodePlaceholder')} />
                <div className="flex gap-2">
                  <Button onClick={joinGroup} disabled={!joinCode.trim()} className="gradient-primary text-primary-foreground">{t('coloc.joinBtn')}</Button>
                  <Button variant="outline" onClick={() => setShowJoin(false)}>{t('coloc.cancel')}</Button>
                </div>
              </CardContent></Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="p-3 gradient-primary rounded-2xl">
            <Users className="h-8 w-8 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-display font-bold">{group.name} 🏠</h1>
            <p className="text-sm text-muted-foreground">{members.length} {members.length > 1 ? t('coloc.members') : t('coloc.member')}</p>
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={leaveGroup}>
          <LogOut className="h-4 w-4 mr-1" />{t('coloc.leaveGroup')}
        </Button>
      </div>

      {/* Invite code */}
      <Card className="glass-card">
        <CardContent className="p-4 md:p-6 flex items-center justify-between flex-wrap gap-4">
          <div>
            <p className="text-sm text-muted-foreground">{t('coloc.inviteCodeLabel')}</p>
            <p className="text-2xl font-mono font-bold tracking-wider">{group.invite_code}</p>
          </div>
          <Button variant="outline" onClick={() => { navigator.clipboard.writeText(group.invite_code); toast.success(t('coloc.codeCopied')); }}>
            <Copy className="h-4 w-4 mr-2" />{t('coloc.copy')}
          </Button>
        </CardContent>
      </Card>

      {/* Group stats cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Target, label: 'Actions totales', value: totalActions, color: 'text-primary' },
          { icon: TrendingUp, label: 'Économies', value: `${totalEuros}€`, color: 'text-eco' },
          { icon: Zap, label: 'Énergie', value: `${members.reduce((s, m) => s + m.kwh, 0)} kWh`, color: 'text-primary' },
          { icon: Droplets, label: 'Eau', value: `${members.reduce((s, m) => s + m.water, 0)}L`, color: 'text-info' },
        ].map((stat, i) => (
          <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="glass-card">
              <CardContent className="pt-4 text-center">
                <stat.icon className={`h-5 w-5 mx-auto mb-1 ${stat.color}`} />
                <p className="text-xl font-display font-bold">{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="ranking" className="gap-2"><Trophy className="h-4 w-4" />Classement</TabsTrigger>
          <TabsTrigger value="comparison" className="gap-2"><BarChart3 className="h-4 w-4" />Comparaison</TabsTrigger>
          <TabsTrigger value="challenges" className="gap-2"><Target className="h-4 w-4" />Défis</TabsTrigger>
        </TabsList>

        {/* Ranking */}
        <TabsContent value="ranking">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2 text-base">
                <Trophy className="h-5 w-5 text-eco" /> Classement des membres
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {members.map((m, i) => {
                const isTop = i === 0 && m.actionCount > 0;
                return (
                  <motion.div key={m.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
                    onClick={() => navigate(`/profile/${m.user_id}`)}
                    className={`flex items-center gap-3 p-3 rounded-xl transition-all cursor-pointer hover:shadow-md ${isTop ? 'bg-eco/10 border border-eco/30' : 'bg-muted/50 border border-transparent hover:border-border'}`}>
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 text-primary font-bold text-sm">
                      {i === 0 && m.actionCount > 0 ? <Crown className="h-4 w-4 text-eco" /> : i + 1}
                    </div>
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={m.avatar_url || ''} />
                      <AvatarFallback className="bg-primary/20 text-primary font-bold">
                        {(m.profile_name || '?')[0].toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{m.profile_name}</p>
                      <p className="text-xs text-muted-foreground">{m.actionCount} actions · {m.euros}€</p>
                    </div>
                    {m.user_id === user?.id && <Badge variant="secondary" className="text-xs">Vous</Badge>}
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: Math.min(m.actionCount, 5) }).map((_, j) => (
                        <CheckCircle key={j} className="h-3 w-3 text-eco" />
                      ))}
                    </div>
                  </motion.div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Comparison */}
        <TabsContent value="comparison">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2 text-base">
                <BarChart3 className="h-5 w-5 text-primary" /> Comparaison des membres
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Actions comparison */}
              <div>
                <p className="text-sm font-medium mb-3 flex items-center gap-2"><Target className="h-4 w-4 text-primary" /> Actions complétées</p>
                {members.map((m, i) => (
                  <div key={m.id} className="flex items-center gap-3 mb-2">
                    <Avatar className="h-7 w-7">
                      <AvatarImage src={m.avatar_url || ''} />
                      <AvatarFallback className="text-xs bg-primary/20 text-primary font-bold">{(m.profile_name || '?')[0].toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span className="text-sm w-24 truncate">{m.profile_name}</span>
                    <div className="flex-1">
                      <Progress value={(m.actionCount / maxActions) * 100} className="h-3" />
                    </div>
                    <span className="text-sm font-bold w-10 text-right">{m.actionCount}</span>
                  </div>
                ))}
              </div>
              {/* Savings comparison */}
              <div>
                <p className="text-sm font-medium mb-3 flex items-center gap-2"><TrendingUp className="h-4 w-4 text-eco" /> Économies (€)</p>
                {members.map(m => {
                  const maxEuros = Math.max(...members.map(x => x.euros), 1);
                  return (
                    <div key={m.id} className="flex items-center gap-3 mb-2">
                      <Avatar className="h-7 w-7">
                        <AvatarImage src={m.avatar_url || ''} />
                        <AvatarFallback className="text-xs bg-primary/20 text-primary font-bold">{(m.profile_name || '?')[0].toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <span className="text-sm w-24 truncate">{m.profile_name}</span>
                      <div className="flex-1">
                        <Progress value={(m.euros / maxEuros) * 100} className="h-3" />
                      </div>
                      <span className="text-sm font-bold w-10 text-right text-eco">{m.euros}€</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Challenges */}
        <TabsContent value="challenges">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2 text-base">
                <Target className="h-5 w-5 text-primary" /> Défis de groupe
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {challenges.map((ch, i) => {
                const progress = Math.min((ch.current / ch.target) * 100, 100);
                const completed = ch.current >= ch.target;
                return (
                  <motion.div key={ch.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                    className={`p-4 rounded-xl border-2 transition-all ${completed ? 'border-eco/40 bg-eco/5' : 'border-border'}`}>
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium">{ch.title}</p>
                      {completed && <Badge className="bg-eco/20 text-eco border-eco/30">✓ Complété</Badge>}
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm text-muted-foreground">
                        <span>{ch.current} / {ch.target} {ch.unit}</span>
                        <span>{Math.round(progress)}%</span>
                      </div>
                      <Progress value={progress} className="h-2.5" />
                    </div>
                  </motion.div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
