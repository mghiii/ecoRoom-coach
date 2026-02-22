import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { Zap, Droplets, Flame, Plus, Camera, BrainCircuit, Loader2, TrendingDown, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';

const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

export default function Consumption() {
  const { user } = useAuth();
  const [consumptions, setConsumptions] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ type: 'electricity', amount: '', cost: '', month: String(new Date().getMonth() + 1), year: String(new Date().getFullYear()) });
  const [analyzing, setAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  const [analyzingData, setAnalyzingData] = useState(false);

  const loadData = async () => {
    if (!user) return;
    const { data } = await supabase.from('consumptions').select('*').eq('user_id', user.id).order('period_year', { ascending: true }).order('period_month', { ascending: true });
    setConsumptions(data || []);
  };

  useEffect(() => { loadData(); }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const unit = form.type === 'water' ? 'm³' : 'kWh';
    const { error } = await supabase.from('consumptions').insert({
      user_id: user.id, type: form.type, amount: parseFloat(form.amount), cost: parseFloat(form.cost),
      unit, period_month: parseInt(form.month), period_year: parseInt(form.year),
    });
    if (error) { toast.error('Erreur lors de la sauvegarde'); return; }
    toast.success('Consommation enregistrée !');
    setShowForm(false);
    setForm({ type: 'electricity', amount: '', cost: '', month: String(new Date().getMonth() + 1), year: String(new Date().getFullYear()) });
    loadData();
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setAnalyzing(true);
    try {
      const path = `${user.id}/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage.from('bills').upload(path, file);
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from('bills').getPublicUrl(path);
      const { data, error } = await supabase.functions.invoke('analyze-bill', { body: { imageUrl: urlData.publicUrl } });
      if (error) throw error;
      if (data?.amount && data?.cost) {
        setForm(prev => ({ ...prev, amount: String(data.amount), cost: String(data.cost), type: data.type || 'electricity' }));
        setShowForm(true);
        toast.success('Facture analysée par l\'IA ! Vérifiez les données.');
      } else {
        toast.info('L\'IA n\'a pas pu extraire les données. Saisissez-les manuellement.');
        setShowForm(true);
      }
    } catch (err: any) {
      toast.error('Erreur: ' + (err.message || 'Erreur inconnue'));
      setShowForm(true);
    }
    setAnalyzing(false);
  };

  const runAIAnalysis = async () => {
    if (!user || consumptions.length === 0) { toast.error('Ajoutez des données de consommation d\'abord'); return; }
    setAnalyzingData(true);
    try {
      const { data: housing } = await supabase.from('housing_profiles').select('*').eq('user_id', user.id).maybeSingle();
      const { data, error } = await supabase.functions.invoke('ai-goal-advice', {
        body: { type: 'analyze_consumption', consumptions, housing },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setAiAnalysis(data);
      setShowAnalysis(true);
      toast.success('Analyse IA terminée !');
    } catch (err: any) {
      toast.error('Erreur: ' + (err.message || 'Impossible d\'analyser'));
    }
    setAnalyzingData(false);
  };

  const chartData = months.map((m, i) => {
    const monthData = consumptions.filter(c => c.period_month === i + 1);
    return {
      name: m,
      electricite: monthData.find(c => c.type === 'electricity')?.cost || 0,
      eau: monthData.find(c => c.type === 'water')?.cost || 0,
      gaz: monthData.find(c => c.type === 'gas')?.cost || 0,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-display font-bold">Suivi Consommation 📊</h1>
          <p className="text-muted-foreground mt-1">Analysez et réduisez vos dépenses énergétiques</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={runAIAnalysis} disabled={analyzingData || consumptions.length === 0}>
            {analyzingData ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Analyse IA...</> : <><BrainCircuit className="h-4 w-4 mr-2" />Analyser avec l'IA</>}
          </Button>
          <label className="cursor-pointer">
            <input type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoUpload} />
            <Button variant="outline" asChild disabled={analyzing}>
              <span><Camera className="h-4 w-4 mr-2" />{analyzing ? 'Analyse IA...' : 'Scanner facture'}</span>
            </Button>
          </label>
          <Button onClick={() => setShowForm(!showForm)}><Plus className="h-4 w-4 mr-2" />Ajouter</Button>
        </div>
      </div>

      {/* Form */}
      {showForm && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
          <Card>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
                <div>
                  <Label>Type</Label>
                  <Select value={form.type} onValueChange={v => setForm(p => ({ ...p, type: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="electricity">⚡ Électricité</SelectItem>
                      <SelectItem value="water">💧 Eau</SelectItem>
                      <SelectItem value="gas">🔥 Gaz</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div><Label>{form.type === 'water' ? 'Volume (m³)' : 'Consommation (kWh)'}</Label><Input type="number" step="0.01" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} required /></div>
                <div><Label>Coût (€)</Label><Input type="number" step="0.01" value={form.cost} onChange={e => setForm(p => ({ ...p, cost: e.target.value }))} required /></div>
                <div>
                  <Label>Mois</Label>
                  <Select value={form.month} onValueChange={v => setForm(p => ({ ...p, month: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{months.map((m, i) => <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <Button type="submit">Enregistrer</Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { icon: Zap, label: 'Électricité', color: 'text-warning', val: consumptions.filter(c => c.type === 'electricity').reduce((s, c) => s + c.cost, 0) },
          { icon: Droplets, label: 'Eau', color: 'text-info', val: consumptions.filter(c => c.type === 'water').reduce((s, c) => s + c.cost, 0) },
          { icon: Flame, label: 'Gaz', color: 'text-destructive', val: consumptions.filter(c => c.type === 'gas').reduce((s, c) => s + c.cost, 0) },
        ].map(s => (
          <Card key={s.label}>
            <CardContent className="p-4 flex items-center gap-4">
              <s.icon className={`h-8 w-8 ${s.color}`} />
              <div><p className="text-sm text-muted-foreground">{s.label}</p><p className="text-2xl font-display font-bold">{s.val.toFixed(0)}€</p></div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Chart */}
      <Card>
        <CardHeader><CardTitle className="font-display">Évolution des coûts (€)</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis dataKey="name" className="text-xs" />
              <YAxis className="text-xs" />
              <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
              <Legend />
              <Bar dataKey="electricite" name="Électricité" fill="hsl(38, 92%, 50%)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="eau" name="Eau" fill="hsl(199, 89%, 48%)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gaz" name="Gaz" fill="hsl(0, 84%, 60%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* AI Analysis Dialog */}
      <Dialog open={showAnalysis} onOpenChange={setShowAnalysis}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display flex items-center gap-2">
              <BrainCircuit className="h-5 w-5 text-primary" />Analyse IA de vos consommations
            </DialogTitle>
          </DialogHeader>
          {aiAnalysis && (
            <div className="space-y-4">
              <p className="text-muted-foreground">{aiAnalysis.summary}</p>

              {aiAnalysis.potential_savings && (
                <Card className="bg-eco/5 border-eco/20">
                  <CardContent className="p-4 flex items-center gap-3">
                    <TrendingDown className="h-8 w-8 text-eco" />
                    <div>
                      <p className="text-sm text-muted-foreground">Économies potentielles</p>
                      <p className="text-2xl font-display font-bold text-eco">{aiAnalysis.potential_savings}€/an</p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {aiAnalysis.comparison && (
                <Card>
                  <CardContent className="p-4">
                    <p className="font-medium mb-1">Comparaison nationale</p>
                    <p className="text-sm text-muted-foreground">{aiAnalysis.comparison.vs_average}</p>
                  </CardContent>
                </Card>
              )}

              {aiAnalysis.anomalies?.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2 flex items-center gap-2"><AlertTriangle className="h-4 w-4 text-warning" />Anomalies détectées</h4>
                  {aiAnalysis.anomalies.map((a: any, i: number) => (
                    <div key={i} className={`p-3 rounded-lg mb-2 ${a.severity === 'critical' ? 'bg-destructive/10 border border-destructive/20' : a.severity === 'warning' ? 'bg-warning/10 border border-warning/20' : 'bg-muted'}`}>
                      <p className="text-sm">{a.message}</p>
                    </div>
                  ))}
                </div>
              )}

              {aiAnalysis.recommendations?.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2 flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-eco" />Recommandations</h4>
                  {aiAnalysis.recommendations.map((r: any, i: number) => (
                    <div key={i} className="p-3 rounded-lg border mb-2">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm">{r.title}</span>
                        <Badge variant={r.priority === 'haute' ? 'destructive' : 'secondary'}>{r.priority}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">{r.description}</p>
                      {r.estimated_savings && <p className="text-xs text-eco mt-1">💰 ~{r.estimated_savings}€/an d'économies</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
