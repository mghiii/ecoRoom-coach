import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { TrendingUp, AlertTriangle, Loader2, Sparkles, Zap, Droplets, Flame, ArrowDown, ArrowUp, RefreshCw, ShieldAlert, Info, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

export default function Predictions() {
  const { user } = useAuth();
  const [housing, setHousing] = useState<any>(null);
  const [consumptions, setConsumptions] = useState<any[]>([]);
  const [predictions, setPredictions] = useState<any[]>([]);
  const [anomalies, setAnomalies] = useState<any[]>([]);
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const [{ data: h }, { data: c }] = await Promise.all([
        supabase.from('housing_profiles').select('*').eq('user_id', user.id).single(),
        supabase.from('consumptions').select('*').eq('user_id', user.id).order('period_year').order('period_month'),
      ]);
      setHousing(h);
      setConsumptions(c || []);
      if (h && c && c.length > 0) fetchInsights(h, c);
    };
    load();
  }, [user]);

  const fetchInsights = async (h: any, c: any[]) => {
    setLoading(true);
    try {
      const [predRes, anomalyRes] = await Promise.all([
        supabase.functions.invoke('ai-energy-insights', { body: { housing: h, consumptions: c, type: 'prediction' } }),
        supabase.functions.invoke('ai-energy-insights', { body: { housing: h, consumptions: c, type: 'anomaly' } }),
      ]);
      if (predRes.data?.predictions) setPredictions(predRes.data.predictions);
      if (anomalyRes.data?.anomalies) setAnomalies(anomalyRes.data.anomalies);
      if (anomalyRes.data?.summary) setSummary(anomalyRes.data.summary);
    } catch (e) {
      console.error(e);
      toast.error("Erreur lors de l'analyse IA");
    }
    setLoading(false);
  };

  const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
  const historyData = months.map((m, i) => {
    const md = consumptions.filter(c => c.period_month === i + 1);
    return { name: m, coût: md.reduce((s, c) => s + (c.cost || 0), 0), kwh: md.filter(c => c.type === 'electricity').reduce((s, c) => s + (c.amount || 0), 0) };
  });

  const predChartData = predictions.map(p => ({
    name: p.month,
    estimation: p.estimated_cost,
    kwh: p.estimated_kwh,
  }));

  const severityIcon = (s: string) => {
    if (s === 'critical') return <ShieldAlert className="h-5 w-5 text-destructive" />;
    if (s === 'warning') return <AlertTriangle className="h-5 w-5 text-warning" />;
    return <Info className="h-5 w-5 text-info" />;
  };

  const severityColor = (s: string) => {
    if (s === 'critical') return 'border-destructive/30 bg-destructive/5';
    if (s === 'warning') return 'border-warning/30 bg-warning/5';
    return 'border-info/30 bg-info/5';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold">Prédictions Énergétiques 🔮</h1>
          <p className="text-muted-foreground mt-1">Projections IA et détection d'anomalies</p>
        </div>
        <Button variant="outline" onClick={() => housing && fetchInsights(housing, consumptions)} disabled={loading}>
          <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />Actualiser
        </Button>
      </div>

      {/* Summary */}
      {summary && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="glass-card border-primary/20">
            <CardContent className="p-4 flex items-start gap-3">
              <Sparkles className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <p className="text-sm">{summary}</p>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Historical Chart */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />Historique des coûts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={historyData}>
                <defs>
                  <linearGradient id="costGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                <XAxis dataKey="name" className="text-xs" />
                <YAxis className="text-xs" />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                <Area type="monotone" dataKey="coût" stroke="hsl(var(--primary))" fill="url(#costGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>

      {/* Predictions */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card className="glass-card border-eco/20">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-eco" />Projections 3 mois
              {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {predictions.length > 0 ? (
              <>
                <div className="grid grid-cols-3 gap-3 mb-4">
                  {predictions.map((p, i) => (
                    <motion.div key={i} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.1 }}>
                      <div className="text-center p-3 rounded-xl bg-eco/5 border border-eco/10">
                        <p className="text-xs text-muted-foreground">{p.month}</p>
                        <p className="text-xl font-display font-bold text-eco">{p.estimated_cost}€</p>
                        <p className="text-xs text-muted-foreground">{p.estimated_kwh} kWh</p>
                        {p.confidence && <Badge variant="secondary" className="mt-1 text-xs">{p.confidence}</Badge>}
                      </div>
                    </motion.div>
                  ))}
                </div>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={predChartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="name" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                    <Bar dataKey="estimation" name="Coût estimé (€)" fill="hsl(var(--eco))" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </>
            ) : !loading ? (
              <p className="text-sm text-muted-foreground text-center py-8">Ajoutez des données de consommation pour obtenir des prédictions IA</p>
            ) : null}
          </CardContent>
        </Card>
      </motion.div>

      {/* Anomalies */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-warning" />Alertes & Anomalies
            </CardTitle>
          </CardHeader>
          <CardContent>
            {anomalies.length > 0 ? (
              <div className="space-y-3">
                {anomalies.map((a, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.1 }}
                    className={`flex items-start gap-3 p-3 rounded-lg border ${severityColor(a.severity)}`}>
                    {severityIcon(a.severity)}
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-sm">{a.type}</p>
                        <Badge variant={a.severity === 'critical' ? 'destructive' : 'secondary'} className="text-xs">{a.severity}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{a.message}</p>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : !loading ? (
              <div className="text-center py-6">
                <CheckCircle2 className="h-10 w-10 text-eco mx-auto mb-2 opacity-50" />
                <p className="text-sm text-muted-foreground">Aucune anomalie détectée</p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
