import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Trophy, Medal, Crown, TrendingUp, Leaf, TrendingDown, Calendar, Loader2 } from 'lucide-react';
import { getLevelFromActions } from '@/lib/badges';

type LeaderEntry = {
  user_id: string;
  full_name: string;
  avatar_url: string | null;
  action_count: number;
  savings_euros: number;
  rank: number;
};

export default function Leaderboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [allTimeEntries, setAllTimeEntries] = useState<LeaderEntry[]>([]);
  const [monthlyEntries, setMonthlyEntries] = useState<LeaderEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('monthly');

  useEffect(() => { loadLeaderboard(); }, []);

  const loadLeaderboard = async () => {
    setLoading(true);
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

    const [{ data: allActions }, { data: monthActions }, { data: tips }, { data: profiles }] = await Promise.all([
      supabase.from('user_actions').select('user_id, tip_id').eq('completed', true),
      supabase.from('user_actions').select('user_id, tip_id, completed_at').eq('completed', true).gte('completed_at', monthStart),
      supabase.from('tips').select('id, impact_euros'),
      supabase.from('profiles').select('user_id, full_name, avatar_url'),
    ]);

    const tipEuros: Record<string, number> = {};
    (tips || []).forEach(t => { tipEuros[t.id] = t.impact_euros || 0; });

    const buildEntries = (actions: any[]): LeaderEntry[] => {
      const map: Record<string, { count: number; euros: number }> = {};
      actions.forEach(a => {
        if (!map[a.user_id]) map[a.user_id] = { count: 0, euros: 0 };
        map[a.user_id].count++;
        map[a.user_id].euros += tipEuros[a.tip_id] || 0;
      });
      return Object.keys(map)
        .map(uid => {
          const p = profiles?.find(p => p.user_id === uid);
          return {
            user_id: uid,
            full_name: p?.full_name || 'Utilisateur',
            avatar_url: p?.avatar_url || null,
            action_count: map[uid].count,
            savings_euros: map[uid].euros,
            rank: 0,
          };
        })
        .sort((a, b) => b.savings_euros - a.savings_euros || b.action_count - a.action_count)
        .map((e, i) => ({ ...e, rank: i + 1 }));
    };

    setAllTimeEntries(buildEntries(allActions || []));
    setMonthlyEntries(buildEntries(monthActions || []));
    setLoading(false);
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="h-6 w-6 text-yellow-500" />;
    if (rank === 2) return <Medal className="h-6 w-6 text-gray-400" />;
    if (rank === 3) return <Medal className="h-6 w-6 text-amber-600" />;
    return <span className="text-lg font-bold text-muted-foreground w-6 text-center">{rank}</span>;
  };

  const getRankBg = (rank: number) => {
    if (rank === 1) return 'bg-yellow-500/10 border-yellow-500/30';
    if (rank === 2) return 'bg-gray-400/10 border-gray-400/30';
    if (rank === 3) return 'bg-amber-600/10 border-amber-600/30';
    return '';
  };

  const entries = tab === 'monthly' ? monthlyEntries : allTimeEntries;
  const myRank = entries.find(e => e.user_id === user?.id);

  const renderEntries = (list: LeaderEntry[]) => (
    <div className="space-y-2">
      {list.length === 0 ? (
        <div className="text-center py-12 space-y-3">
          <Trophy className="h-12 w-12 text-muted-foreground/40 mx-auto" />
          <p className="text-muted-foreground">Aucune action complétée pour le moment</p>
        </div>
      ) : (
        list.map((entry, i) => {
          const level = getLevelFromActions(entry.action_count);
          return (
            <motion.div key={entry.user_id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
              onClick={() => navigate(`/profile/${entry.user_id}`)}
              className={`flex items-center gap-4 p-3 rounded-xl border transition-colors cursor-pointer hover:shadow-md ${getRankBg(entry.rank)} ${entry.user_id === user?.id ? 'ring-2 ring-primary/30' : ''}`}>
              <div className="flex items-center justify-center w-8">{getRankIcon(entry.rank)}</div>
              {entry.avatar_url ? (
                <img src={entry.avatar_url} alt="" className="h-10 w-10 rounded-xl object-cover" />
              ) : (
                <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center font-bold text-muted-foreground">
                  {entry.full_name[0]?.toUpperCase()}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-sm truncate">{entry.full_name}</p>
                  {entry.user_id === user?.id && <Badge variant="secondary" className="text-xs">Vous</Badge>}
                </div>
                <p className="text-xs text-muted-foreground">{level.emoji} {level.name}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="font-display font-bold text-eco">{entry.savings_euros}€</p>
                <p className="text-xs text-muted-foreground">{entry.action_count} actions</p>
              </div>
            </motion.div>
          );
        })
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-3 gradient-primary rounded-2xl">
          <Trophy className="h-8 w-8 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-display font-bold">Classement 🏆</h1>
          <p className="text-muted-foreground">Les éco-champions qui économisent le plus</p>
        </div>
      </div>

      {myRank && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
          <Card className="glass-card glow-primary">
            <CardContent className="flex items-center gap-4 py-4">
              <div className="p-3 bg-primary/10 rounded-xl">
                <TrendingUp className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Votre position</p>
                <p className="text-2xl font-display font-bold">#{myRank.rank}</p>
              </div>
              <div className="ml-auto text-right">
                <p className="text-sm text-muted-foreground">Économies</p>
                <p className="text-2xl font-display font-bold text-eco">{myRank.savings_euros}€</p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="monthly" className="gap-2"><Calendar className="h-4 w-4" />Top du Mois</TabsTrigger>
          <TabsTrigger value="alltime" className="gap-2"><Trophy className="h-4 w-4" />Général</TabsTrigger>
        </TabsList>
        <TabsContent value="monthly">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2 text-base">
                <Leaf className="h-5 w-5 text-eco" /> Top Économiseurs du Mois
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div> : renderEntries(monthlyEntries)}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="alltime">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2 text-base">
                <Trophy className="h-5 w-5 text-primary" /> Classement Général
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading ? <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div> : renderEntries(allTimeEntries)}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
