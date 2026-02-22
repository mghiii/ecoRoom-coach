import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Bell, BellOff, BrainCircuit, CloudSun, Zap, Droplets, Flame, Loader2, Sparkles, Check, Trash2, RefreshCw, Lightbulb, ShieldAlert, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';

type SmartAlert = { title: string; message: string; category: string; priority: string; actionable: boolean; action_text?: string };

export default function SmartNotifications() {
  const { user } = useAuth();
  const [notifs, setNotifs] = useState<any[]>([]);
  const [smartAlerts, setSmartAlerts] = useState<SmartAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [prefs, setPrefs] = useState({ energy: true, water: true, weather: true, tips: true });

  useEffect(() => {
    if (!user) return;
    loadNotifs();
    generateSmartAlerts();
  }, [user]);

  const loadNotifs = async () => {
    if (!user) return;
    const { data } = await supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(20);
    setNotifs(data || []);
  };

  const generateSmartAlerts = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [{ data: housing }, { data: consumptions }] = await Promise.all([
        supabase.from('housing_profiles').select('*').eq('user_id', user.id).maybeSingle(),
        supabase.from('consumptions').select('*').eq('user_id', user.id).order('period_year', { ascending: false }).limit(12),
      ]);
      if (!housing) { setLoading(false); return; }

      const { data } = await supabase.functions.invoke('ai-smart-notifications', {
        body: { housing, consumptions: consumptions || [], preferences: prefs },
      });
      if (data?.alerts) setSmartAlerts(data.alerts);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const markRead = async (id: string) => {
    await supabase.from('notifications').update({ read: true }).eq('id', id);
    loadNotifs();
  };

  const deleteNotif = async (id: string) => {
    await supabase.from('notifications').delete().eq('id', id);
    loadNotifs();
  };

  const saveAlert = async (alert: SmartAlert) => {
    if (!user) return;
    await supabase.from('notifications').insert({
      user_id: user.id,
      title: alert.title,
      message: alert.message,
      type: alert.category,
    });
    toast.success('Alerte enregistrée dans vos notifications');
    loadNotifs();
  };

  const categoryIcon = (cat: string) => {
    switch (cat) {
      case 'energy': return <Zap className="h-5 w-5 text-warning" />;
      case 'water': return <Droplets className="h-5 w-5 text-info" />;
      case 'weather': return <CloudSun className="h-5 w-5 text-primary" />;
      case 'savings': return <TrendingDown className="h-5 w-5 text-eco" />;
      case 'alert': return <ShieldAlert className="h-5 w-5 text-destructive" />;
      default: return <Lightbulb className="h-5 w-5 text-eco" />;
    }
  };

  const priorityColor = (p: string) => {
    if (p === 'high') return 'bg-destructive/10 border-destructive/20 text-destructive';
    if (p === 'medium') return 'bg-warning/10 border-warning/20 text-warning';
    return 'bg-eco/10 border-eco/20 text-eco';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold">Notifications Intelligentes 🧠</h1>
          <p className="text-muted-foreground mt-1">Alertes IA personnalisées selon vos habitudes</p>
        </div>
        <Button variant="outline" onClick={generateSmartAlerts} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />Actualiser
        </Button>
      </div>

      {/* Preferences */}
      <Card className="glass-card">
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-base">Préférences d'alertes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { key: 'energy' as const, icon: Zap, label: 'Énergie', color: 'text-warning' },
              { key: 'water' as const, icon: Droplets, label: 'Eau', color: 'text-info' },
              { key: 'weather' as const, icon: CloudSun, label: 'Météo', color: 'text-primary' },
              { key: 'tips' as const, icon: Lightbulb, label: 'Conseils', color: 'text-eco' },
            ].map(p => (
              <div key={p.key} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2">
                  <p.icon className={`h-4 w-4 ${p.color}`} />
                  <span className="text-sm font-medium">{p.label}</span>
                </div>
                <Switch checked={prefs[p.key]} onCheckedChange={v => setPrefs(prev => ({ ...prev, [p.key]: v }))} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Smart AI Alerts */}
      <Card className="glass-card border-primary/20">
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-base flex items-center gap-2">
            <BrainCircuit className="h-5 w-5 text-primary" />
            Alertes IA générées
            {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {smartAlerts.length > 0 ? (
            <div className="space-y-3">
              {smartAlerts.map((alert, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                  className="flex items-start gap-3 p-4 rounded-xl border bg-card/50">
                  {categoryIcon(alert.category)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm">{alert.title}</p>
                      <Badge className={`text-xs ${priorityColor(alert.priority)}`}>{alert.priority}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{alert.message}</p>
                    {alert.actionable && alert.action_text && (
                      <p className="text-xs text-primary mt-1 font-medium">💡 {alert.action_text}</p>
                    )}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => saveAlert(alert)} title="Sauvegarder">
                    <Bell className="h-4 w-4" />
                  </Button>
                </motion.div>
              ))}
            </div>
          ) : !loading ? (
            <div className="text-center py-8">
              <Sparkles className="h-10 w-10 mx-auto mb-2 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">Cliquez sur "Actualiser" pour générer des alertes IA personnalisées</p>
              <Button className="mt-3" size="sm" onClick={generateSmartAlerts}>
                <Sparkles className="h-4 w-4 mr-2" />Générer mes alertes
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Existing Notifications */}
      <Card className="glass-card">
        <CardHeader className="pb-3">
          <CardTitle className="font-display text-base flex items-center gap-2">
            <Bell className="h-5 w-5" />Historique des notifications
          </CardTitle>
        </CardHeader>
        <CardContent>
          {notifs.length === 0 ? (
            <div className="text-center py-8">
              <BellOff className="h-10 w-10 mx-auto mb-2 text-muted-foreground/30" />
              <p className="text-sm text-muted-foreground">Aucune notification</p>
            </div>
          ) : (
            <div className="space-y-2">
              {notifs.map((n, i) => (
                <motion.div key={n.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }}
                  className={`flex items-center justify-between p-3 rounded-lg border ${n.read ? 'opacity-50' : ''}`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`h-2 w-2 rounded-full flex-shrink-0 ${n.read ? 'bg-muted-foreground' : 'bg-primary'}`} />
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate">{n.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{n.message}</p>
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    {!n.read && <Button variant="ghost" size="icon" onClick={() => markRead(n.id)}><Check className="h-4 w-4" /></Button>}
                    <Button variant="ghost" size="icon" onClick={() => deleteNotif(n.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
