import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Users, Search, Trophy, Crown, Award, Star, Zap, Droplets, TrendingDown, X } from 'lucide-react';
import { ALL_BADGES, getUnlockedBadges, getLevelFromActions, type BadgeStats } from '@/lib/badges';

export default function AdminUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [selectedUserBadgeStats, setSelectedUserBadgeStats] = useState<BadgeStats | null>(null);

  useEffect(() => {
    const load = async () => {
      const [{ data: profiles }, { data: actions }, { data: tips }, { data: colocMembers }, { data: colocGroups }, { data: consumptions }] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('user_actions').select('user_id, tip_id, completed, completed_at, tips(category, impact_euros, impact_kwh, impact_water_liters)').eq('completed', true),
        supabase.from('tips').select('id, impact_euros'),
        supabase.from('colocation_members').select('user_id, group_id'),
        supabase.from('colocation_groups').select('id, name, created_by'),
        supabase.from('consumptions').select('user_id, id'),
      ]);

      const tipEuros: Record<string, number> = {};
      (tips || []).forEach(t => { tipEuros[t.id] = t.impact_euros || 0; });

      const now = new Date();
      const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

      const userActionMap: Record<string, any[]> = {};
      (actions || []).forEach((a: any) => {
        if (!userActionMap[a.user_id]) userActionMap[a.user_id] = [];
        userActionMap[a.user_id].push(a);
      });

      const userColocMap: Record<string, string[]> = {};
      (colocMembers || []).forEach((m: any) => {
        if (!userColocMap[m.user_id]) userColocMap[m.user_id] = [];
        userColocMap[m.user_id].push(m.group_id);
      });
      const colocLeaders = new Set((colocGroups || []).map((g: any) => g.created_by));

      const consMap: Record<string, number> = {};
      (consumptions || []).forEach((c: any) => { consMap[c.user_id] = (consMap[c.user_id] || 0) + 1; });

      setUsers((profiles || []).map(p => {
        const userActions = userActionMap[p.user_id] || [];
        const monthlyActions = userActions.filter((a: any) => a.completed_at && a.completed_at >= monthStart);
        let euros = 0, kwh = 0, water = 0;
        const cats: Set<string> = new Set();
        userActions.forEach((a: any) => {
          if (a.tips) {
            euros += a.tips.impact_euros || 0;
            kwh += a.tips.impact_kwh || 0;
            water += a.tips.impact_water_liters || 0;
            cats.add(a.tips.category);
          }
        });
        const colocGroupIds = userColocMap[p.user_id] || [];
        const colocName = colocGroupIds.length > 0
          ? (colocGroups || []).find((g: any) => colocGroupIds.includes(g.id))?.name
          : null;
        return {
          ...p,
          completedActions: userActions.length,
          monthlyActions: monthlyActions.length,
          savings: euros,
          kwh,
          water,
          categories: Array.from(cats),
          hasColoc: colocGroupIds.length > 0,
          isColocLeader: colocLeaders.has(p.user_id),
          colocName,
          totalConsumptionEntries: consMap[p.user_id] || 0,
        };
      }));
    };
    load();
  }, []);

  const filtered = users.filter(u =>
    (u.full_name || '').toLowerCase().includes(search.toLowerCase())
  );

  const topUser = [...users].sort((a, b) => b.savings - a.savings)[0];

  const openUserProfile = (u: any) => {
    setSelectedUser(u);
    setSelectedUserBadgeStats({
      completedActions: u.completedActions,
      euros: u.savings,
      kwh: u.kwh,
      water: u.water,
      categories: u.categories,
      hasColoc: u.hasColoc,
      isColocLeader: u.isColocLeader,
      consecutiveDays: 0,
      monthlyActions: u.monthlyActions,
      totalConsumptionEntries: u.totalConsumptionEntries,
      hasAvatar: !!u.avatar_url,
      hasHousingProfile: false,
    });
  };

  const selectedLevel = selectedUser ? getLevelFromActions(selectedUser.completedActions) : null;
  const selectedBadges = selectedUserBadgeStats ? getUnlockedBadges(selectedUserBadgeStats) : [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-display font-bold">Utilisateurs 👥</h1>
        <Badge variant="secondary" className="text-sm">{users.length} inscrits</Badge>
      </div>

      {topUser && topUser.savings > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="bg-gradient-to-r from-yellow-500/10 to-eco/10 border-yellow-500/20">
            <CardContent className="flex items-center gap-4 py-4 cursor-pointer" onClick={() => openUserProfile(topUser)}>
              <Crown className="h-8 w-8 text-yellow-500" />
              <Avatar className="h-12 w-12">
                {topUser.avatar_url ? <AvatarImage src={topUser.avatar_url} /> : null}
                <AvatarFallback>{(topUser.full_name || '?')[0]?.toUpperCase()}</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm text-muted-foreground">Meilleur économiseur</p>
                <p className="font-display font-bold text-lg">{topUser.full_name || 'Anonyme'}</p>
              </div>
              <div className="ml-auto text-right">
                <p className="font-display font-bold text-eco text-xl">{topUser.savings}€</p>
                <p className="text-xs text-muted-foreground">{topUser.completedActions} actions</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Rechercher un utilisateur..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Utilisateur</TableHead>
              <TableHead>Inscrit le</TableHead>
              <TableHead>Actions</TableHead>
              <TableHead>Économies</TableHead>
              <TableHead>Niveau</TableHead>
              <TableHead>Coloc</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(u => {
              const level = getLevelFromActions(u.completedActions);
              return (
                <TableRow key={u.id} className="cursor-pointer hover:bg-muted/50" onClick={() => openUserProfile(u)}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        {u.avatar_url ? <AvatarImage src={u.avatar_url} /> : null}
                        <AvatarFallback className="text-xs">{(u.full_name || '?')[0]?.toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{u.full_name || 'Anonyme'}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{new Date(u.created_at).toLocaleDateString('fr-FR')}</TableCell>
                  <TableCell>{u.completedActions}</TableCell>
                  <TableCell className="font-medium text-eco">{u.savings}€</TableCell>
                  <TableCell><Badge variant="secondary">{level.emoji} {level.name}</Badge></TableCell>
                  <TableCell>{u.colocName ? <Badge variant="outline" className="text-xs">🏠 {u.colocName}</Badge> : <span className="text-muted-foreground text-xs">—</span>}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {/* User Profile Dialog */}
      <Dialog open={!!selectedUser} onOpenChange={() => setSelectedUser(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display">Profil Utilisateur</DialogTitle>
          </DialogHeader>
          {selectedUser && selectedLevel && (
            <div className="space-y-5">
              {/* Profile header */}
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  {selectedUser.avatar_url && <AvatarImage src={selectedUser.avatar_url} />}
                  <AvatarFallback className="text-xl">{(selectedUser.full_name || '?')[0]?.toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h3 className="font-display font-bold text-lg">{selectedUser.full_name || 'Anonyme'}</h3>
                  <p className="text-sm text-muted-foreground">Inscrit le {new Date(selectedUser.created_at).toLocaleDateString('fr-FR')}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary">{selectedLevel.emoji} {selectedLevel.name}</Badge>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: selectedLevel.stars }).map((_, i) => (
                        <Star key={i} className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-eco/10 text-center">
                  <TrendingDown className="h-5 w-5 text-eco mx-auto mb-1" />
                  <p className="text-lg font-bold text-eco">{selectedUser.savings}€</p>
                  <p className="text-xs text-muted-foreground">Économies</p>
                </div>
                <div className="p-3 rounded-xl bg-warning/10 text-center">
                  <Zap className="h-5 w-5 text-warning mx-auto mb-1" />
                  <p className="text-lg font-bold">{selectedUser.kwh} kWh</p>
                  <p className="text-xs text-muted-foreground">Énergie</p>
                </div>
                <div className="p-3 rounded-xl bg-info/10 text-center">
                  <Droplets className="h-5 w-5 text-info mx-auto mb-1" />
                  <p className="text-lg font-bold">{Math.round(selectedUser.water / 1000)}m³</p>
                  <p className="text-xs text-muted-foreground">Eau</p>
                </div>
              </div>

              {/* Colocation info */}
              {selectedUser.hasColoc && (
                <div className="flex items-center gap-2 flex-wrap">
                  {selectedUser.isColocLeader && <Badge className="bg-primary/10 text-primary border-primary/20">🏡 Chef de coloc</Badge>}
                  {selectedUser.colocName && <Badge variant="outline">🏠 {selectedUser.colocName}</Badge>}
                </div>
              )}

              {/* Actions progress */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-medium">{selectedUser.completedActions} actions complétées</p>
                  {selectedUser.monthlyActions > 0 && <Badge variant="secondary" className="text-xs">{selectedUser.monthlyActions} ce mois</Badge>}
                </div>
                <Progress value={Math.min(100, (selectedUser.completedActions / Math.max(selectedLevel.next, 1)) * 100)} className="h-2" />
              </div>

              {/* Badges */}
              <div>
                <p className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-eco" /> Badges ({selectedBadges.length}/{ALL_BADGES.length})
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {ALL_BADGES.map(b => {
                    const unlocked = selectedBadges.some(u => u.id === b.id);
                    return (
                      <div key={b.id} className={`p-2 rounded-lg text-center border transition-all ${unlocked ? 'border-eco/40 bg-eco/5' : 'border-border opacity-30 grayscale'}`}>
                        <p className="text-xl">{b.emoji}</p>
                        <p className="text-[10px] font-medium mt-0.5 truncate">{b.name}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
