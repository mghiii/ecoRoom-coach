import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Users, Lightbulb, CheckCircle, TrendingUp, Brain, AlertTriangle, Info, CheckCircle2, Loader2, BarChart3, Zap, Droplets, Flame, RefreshCw, ArrowUpRight, ArrowDownRight, FileDown, Crown, Medal, Trophy } from 'lucide-react';
import { getLevelFromActions } from '@/lib/badges';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, AreaChart, Area } from 'recharts';
import { toast } from 'sonner';
import jsPDF from 'jspdf';

const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];

export default function AdminDashboard() {
  const [stats, setStats] = useState({ users: 0, tips: 0, actions: 0, totalEuros: 0 });
  const [consumptions, setConsumptions] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [aiInsights, setAiInsights] = useState<any>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [userGrowth, setUserGrowth] = useState<any[]>([]);
  const [topUsers, setTopUsers] = useState<any[]>([]);

  const loadData = async () => {
    const [{ count: usersCount }, { count: tipsCount }, { data: actions }, { data: tips }, { data: allConsumptions }, { data: profiles }, { data: colocGroups }, { data: colocMembers }] = await Promise.all([
      supabase.from('profiles').select('*', { count: 'exact', head: true }),
      supabase.from('tips').select('*', { count: 'exact', head: true }),
      supabase.from('user_actions').select('user_id, tip_id, completed_at').eq('completed', true),
      supabase.from('tips').select('id, impact_euros'),
      supabase.from('consumptions').select('*'),
      supabase.from('profiles').select('*').order('created_at', { ascending: true }),
      supabase.from('colocation_groups').select('id, name, created_by'),
      supabase.from('colocation_members').select('group_id, user_id'),
    ]);

    const tipEuros: Record<string, number> = {};
    (tips || []).forEach((t: any) => { tipEuros[t.id] = t.impact_euros || 0; });

    const totalEuros = Object.values(tipEuros).reduce((s, v) => s + v, 0);
    const st = { users: usersCount || 0, tips: (tips || []).length, actions: actions?.length || 0, totalEuros };
    setStats(st);
    setConsumptions(allConsumptions || []);
    setUsers(profiles || []);

    // Build user growth data
    const growthMap: Record<string, number> = {};
    (profiles || []).forEach((p: any) => {
      const d = new Date(p.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      growthMap[key] = (growthMap[key] || 0) + 1;
    });
    let cumulative = 0;
    const growth = Object.keys(growthMap).sort().map(k => {
      cumulative += growthMap[k];
      const [y, m] = k.split('-');
      return { name: `${months[parseInt(m) - 1]} ${y.slice(2)}`, nouveaux: growthMap[k], total: cumulative };
    });
    setUserGrowth(growth);

    // Build top users with savings, badges, coloc, stars
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

    const userStats: Record<string, { actions: number; monthlyActions: number; savings: number; categories: Set<string> }> = {};
    (actions || []).forEach((a: any) => {
      if (!userStats[a.user_id]) userStats[a.user_id] = { actions: 0, monthlyActions: 0, savings: 0, categories: new Set() };
      userStats[a.user_id].actions++;
      userStats[a.user_id].savings += tipEuros[a.tip_id] || 0;
      if (a.completed_at && a.completed_at >= monthStart) userStats[a.user_id].monthlyActions++;
    });

    // Coloc membership map
    const userColocMap: Record<string, string[]> = {};
    (colocMembers || []).forEach((m: any) => {
      if (!userColocMap[m.user_id]) userColocMap[m.user_id] = [];
      userColocMap[m.user_id].push(m.group_id);
    });
    const colocLeaders = new Set((colocGroups || []).map((g: any) => g.created_by));

    const topList = Object.entries(userStats)
      .sort(([, a], [, b]) => b.savings - a.savings || b.actions - a.actions)
      .slice(0, 8)
      .map(([uid, s]) => {
        const prof = (profiles || []).find((p: any) => p.user_id === uid);
        const level = getLevelFromActions(s.actions);
        const colocGroupIds = userColocMap[uid] || [];
        const colocName = colocGroupIds.length > 0
          ? (colocGroups || []).find((g: any) => colocGroupIds.includes(g.id))?.name
          : null;
        return {
          user_id: uid,
          full_name: prof?.full_name || 'Anonyme',
          avatar_url: prof?.avatar_url,
          actions: s.actions,
          monthlyActions: s.monthlyActions,
          savings: s.savings,
          level,
          isColocLeader: colocLeaders.has(uid),
          colocName,
          badgeCount: s.actions >= 50 ? 8 : s.actions >= 20 ? 6 : s.actions >= 10 ? 4 : s.actions >= 5 ? 3 : s.actions >= 1 ? 1 : 0,
        };
      });
    setTopUsers(topList);

    return { st, allConsumptions, profiles };
  };

  const fetchAI = async (st: any, cons: any, profs: any) => {
    setAiLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-admin-insights', {
        body: { stats: st, consumptions: (cons || []).slice(0, 50), users: (profs || []).map((u: any) => ({ name: u.full_name, created: u.created_at })).slice(0, 20) },
      });
      if (error) throw error;
      setAiInsights(data);
    } catch (err: any) {
      console.error('AI insights error:', err);
      toast.error("Erreur lors de l'analyse IA");
    }
    setAiLoading(false);
  };

  const generatePDF = async () => {
    setPdfLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-admin-report', {
        body: { stats, consumptions: consumptions.slice(0, 30), users: users.map((u: any) => ({ name: u.full_name, created: u.created_at })).slice(0, 15), month: new Date().getMonth() + 1, year: new Date().getFullYear() },
      });
      if (error) throw error;

      const pdf = new jsPDF();
      const pageW = pdf.internal.pageSize.getWidth();
      let y = 20;

      const addText = (text: string, size: number, bold = false, color: [number, number, number] = [30, 30, 30]) => {
        pdf.setFontSize(size);
        pdf.setFont('helvetica', bold ? 'bold' : 'normal');
        pdf.setTextColor(...color);
        const lines = pdf.splitTextToSize(text, pageW - 40);
        if (y + lines.length * (size * 0.5) > 270) { pdf.addPage(); y = 20; }
        pdf.text(lines, 20, y);
        y += lines.length * (size * 0.5) + 4;
      };

      const addSeparator = () => { pdf.setDrawColor(200, 200, 200); pdf.line(20, y, pageW - 20, y); y += 6; };

      // Header
      pdf.setFillColor(16, 185, 129);
      pdf.rect(0, 0, pageW, 40, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(20);
      pdf.setFont('helvetica', 'bold');
      pdf.text(data.title || 'Rapport Mensuel EcoHome Coach', 20, 26);
      pdf.setFontSize(10);
      pdf.text(data.date || new Date().toLocaleDateString('fr-FR'), pageW - 60, 26);
      y = 50;

      // Executive Summary
      addText('Résumé Exécutif', 14, true, [16, 185, 129]);
      addText(data.executive_summary || 'Aucune donnée', 10);
      addSeparator();

      // KPIs
      if (data.kpis?.length) {
        addText('Indicateurs Clés', 14, true, [16, 185, 129]);
        data.kpis.forEach((k: any) => {
          addText(`• ${k.label}: ${k.value} (${k.trend === 'up' ? '↑' : k.trend === 'down' ? '↓' : '→'}) — ${k.comment || ''}`, 10);
        });
        addSeparator();
      }

      // Consumption
      if (data.consumption_analysis?.commentary) {
        addText('Analyse des Consommations', 14, true, [16, 185, 129]);
        if (data.consumption_analysis.breakdown?.length) {
          data.consumption_analysis.breakdown.forEach((b: any) => addText(`• ${b.type}: ${b.cost}€ (${b.percentage}%)`, 10));
        }
        addText(data.consumption_analysis.commentary, 10);
        addSeparator();
      }

      // Anomalies
      if (data.anomalies?.length) {
        addText('Anomalies Détectées', 14, true, [220, 50, 50]);
        data.anomalies.forEach((a: any) => {
          addText(`⚠ [${a.severity?.toUpperCase()}] ${a.description}`, 10, false, a.severity === 'high' ? [220, 50, 50] : [30, 30, 30]);
          addText(`   → ${a.recommendation}`, 9);
        });
        addSeparator();
      }

      // Recommendations
      if (data.recommendations?.length) {
        addText('Recommandations', 14, true, [16, 185, 129]);
        data.recommendations.forEach((r: any) => {
          addText(`• [${r.priority?.toUpperCase()}] ${r.title}`, 10, true);
          addText(`  ${r.description}`, 9);
          if (r.expected_impact) addText(`  Impact attendu: ${r.expected_impact}`, 9, false, [16, 185, 129]);
        });
        addSeparator();
      }

      // Forecast
      if (data.forecast?.commentary) {
        addText('Prévisions', 14, true, [16, 185, 129]);
        if (data.forecast.next_month_cost) addText(`Coût prévu: ${data.forecast.next_month_cost}`, 10);
        if (data.forecast.next_month_savings) addText(`Économies prévues: ${data.forecast.next_month_savings}`, 10);
        addText(data.forecast.commentary, 10);
        addSeparator();
      }

      // Conclusion
      if (data.conclusion) {
        addText('Conclusion', 14, true, [16, 185, 129]);
        addText(data.conclusion, 10);
      }

      // Footer
      const pages = pdf.getNumberOfPages();
      for (let i = 1; i <= pages; i++) {
        pdf.setPage(i);
        pdf.setFontSize(8);
        pdf.setTextColor(150, 150, 150);
        pdf.text(`EcoHome Coach — Page ${i}/${pages}`, pageW / 2, 290, { align: 'center' });
      }

      pdf.save(`ecohome-rapport-${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}.pdf`);
      toast.success('Rapport PDF téléchargé !');
    } catch (err: any) {
      console.error('PDF generation error:', err);
      toast.error("Erreur lors de la génération du rapport");
    }
    setPdfLoading(false);
  };

  useEffect(() => {
    loadData().then(({ st, allConsumptions, profiles }) => fetchAI(st, allConsumptions, profiles));
  }, []);

  // Consumption by type
  const consumptionByType = [
    { name: 'Électricité', value: consumptions.filter(c => c.type === 'electricity').reduce((s, c) => s + (c.cost || 0), 0), color: 'hsl(38, 92%, 50%)' },
    { name: 'Eau', value: consumptions.filter(c => c.type === 'water').reduce((s, c) => s + (c.cost || 0), 0), color: 'hsl(199, 89%, 48%)' },
    { name: 'Gaz', value: consumptions.filter(c => c.type === 'gas').reduce((s, c) => s + (c.cost || 0), 0), color: 'hsl(0, 84%, 60%)' },
  ].filter(c => c.value > 0);

  // Monthly consumption trend
  const monthlyTrend = months.map((m, i) => {
    const monthData = consumptions.filter(c => c.period_month === i + 1);
    return {
      name: m,
      electricite: monthData.filter(c => c.type === 'electricity').reduce((s, c) => s + (c.cost || 0), 0),
      eau: monthData.filter(c => c.type === 'water').reduce((s, c) => s + (c.cost || 0), 0),
      gaz: monthData.filter(c => c.type === 'gas').reduce((s, c) => s + (c.cost || 0), 0),
    };
  });

  const summaryCards = [
    { icon: Users, label: 'Utilisateurs', value: stats.users, color: 'text-primary', bg: 'bg-primary/10' },
    { icon: Lightbulb, label: 'Conseils', value: stats.tips, color: 'text-eco', bg: 'bg-eco/10' },
    { icon: CheckCircle, label: 'Actions', value: stats.actions, color: 'text-warning', bg: 'bg-warning/10' },
    { icon: TrendingUp, label: 'Économies', value: `${stats.totalEuros}€`, color: 'text-info', bg: 'bg-info/10' },
  ];

  const alertIcon = (type: string) => {
    if (type === 'warning') return <AlertTriangle className="h-4 w-4 text-warning" />;
    if (type === 'success') return <CheckCircle2 className="h-4 w-4 text-eco" />;
    return <Info className="h-4 w-4 text-info" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-display font-bold">Dashboard Admin 🛡️</h1>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={generatePDF} disabled={pdfLoading}>
            {pdfLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileDown className="h-4 w-4 mr-2" />}
            Rapport PDF
          </Button>
          <Button variant="outline" size="sm" onClick={() => loadData().then(({ st, allConsumptions, profiles }) => fetchAI(st, allConsumptions, profiles))} disabled={aiLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${aiLoading ? 'animate-spin' : ''}`} />Actualiser IA
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {summaryCards.map((c, i) => (
          <motion.div key={c.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <Card className="glass-card">
              <CardContent className="p-5 flex items-center gap-4">
                <div className={`p-3 rounded-xl ${c.bg}`}><c.icon className={`h-6 w-6 ${c.color}`} /></div>
                <div><p className="text-sm text-muted-foreground">{c.label}</p><p className="text-2xl font-display font-bold">{c.value}</p></div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Top Users */}
      {topUsers.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="font-display text-lg flex items-center gap-2">
                <Trophy className="h-5 w-5 text-eco" /> Top Utilisateurs — Meilleurs Économiseurs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {topUsers.map((u: any, i: number) => (
                  <div key={u.user_id} className={`flex items-center gap-3 p-4 rounded-xl transition-all ${i === 0 ? 'bg-gradient-to-r from-yellow-500/10 to-eco/5 border border-yellow-500/20' : i < 3 ? 'bg-muted/60 border border-border/50' : 'bg-muted/30'}`}>
                    <div className="w-7 flex justify-center flex-shrink-0">
                      {i === 0 ? <Crown className="h-6 w-6 text-yellow-500" /> : i === 1 ? <Medal className="h-5 w-5 text-gray-400" /> : i === 2 ? <Medal className="h-5 w-5 text-amber-600" /> : <span className="text-sm font-bold text-muted-foreground">{i + 1}</span>}
                    </div>
                    <Avatar className="h-10 w-10">
                      {u.avatar_url ? <AvatarImage src={u.avatar_url} /> : null}
                      <AvatarFallback>{(u.full_name || '?')[0]?.toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold">{u.full_name}</p>
                        {u.isColocLeader && <Badge variant="outline" className="text-xs border-primary/30 text-primary">🏡 Chef coloc</Badge>}
                        {u.colocName && <Badge variant="outline" className="text-xs border-eco/30 text-eco">🏠 {u.colocName}</Badge>}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs text-muted-foreground">{u.level.emoji} {u.level.name}</span>
                        <span className="text-muted-foreground">·</span>
                        <span className="flex items-center gap-0.5">
                          {Array.from({ length: u.level.stars }).map((_: any, j: number) => (
                            <span key={j} className="text-yellow-400 text-xs">★</span>
                          ))}
                        </span>
                        <span className="text-muted-foreground">·</span>
                        <span className="text-xs text-muted-foreground">{u.badgeCount} badges</span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="font-display font-bold text-eco">{u.savings}€</p>
                      <p className="text-xs text-muted-foreground">{u.actions} actions{u.monthlyActions > 0 ? ` (${u.monthlyActions} ce mois)` : ''}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* AI Insights */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card className="glass-card border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-lg flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" /> Analyse IA de la plateforme
              {aiLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {aiInsights ? (
              <div className="space-y-5">
                <p className="text-sm text-muted-foreground leading-relaxed">{aiInsights.global_summary}</p>

                {/* Engagement Score */}
                {aiInsights.engagement_score != null && (
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-muted-foreground">Score d'engagement</span>
                      <span className="font-bold text-primary">{aiInsights.engagement_score}/100</span>
                    </div>
                    <Progress value={aiInsights.engagement_score} className="h-2" />
                  </div>
                )}

                {/* Trends */}
                {aiInsights.trends?.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {aiInsights.trends.map((t: any, i: number) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/50 text-center">
                        <p className="text-xs text-muted-foreground">{t.label}</p>
                        <p className="text-lg font-display font-bold">{t.value}</p>
                        {t.change && (
                          <div className={`flex items-center justify-center gap-1 text-xs ${t.positive ? 'text-eco' : 'text-destructive'}`}>
                            {t.positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                            {t.change}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Alerts */}
                {aiInsights.alerts?.length > 0 && (
                  <div className="space-y-2">
                    {aiInsights.alerts.map((a: any, i: number) => (
                      <div key={i} className={`flex items-start gap-2 p-3 rounded-lg ${a.type === 'warning' ? 'bg-warning/10 border border-warning/20' : a.type === 'success' ? 'bg-eco/10 border border-eco/20' : 'bg-info/10 border border-info/20'}`}>
                        {alertIcon(a.type)}
                        <p className="text-sm">{a.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Recommendations */}
                {aiInsights.recommendations?.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold">Recommandations IA</p>
                    {aiInsights.recommendations.map((r: any, i: number) => (
                      <div key={i} className="p-3 rounded-lg bg-muted/50 border">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-sm font-medium">{r.title}</p>
                          <Badge variant={r.priority === 'high' ? 'destructive' : 'secondary'} className="text-xs">{r.priority}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{r.description}</p>
                        {r.impact && <p className="text-xs text-eco mt-1">Impact: {r.impact}</p>}
                      </div>
                    ))}
                  </div>
                )}

                {/* Predictions */}
                {aiInsights.predictions && (
                  <div className="grid grid-cols-3 gap-3">
                    {aiInsights.predictions.next_month_savings && (
                      <div className="p-3 rounded-lg bg-eco/10 text-center">
                        <p className="text-xs text-muted-foreground">Économies prévues</p>
                        <p className="text-lg font-bold text-eco">{aiInsights.predictions.next_month_savings}</p>
                      </div>
                    )}
                    {aiInsights.predictions.user_growth && (
                      <div className="p-3 rounded-lg bg-primary/10 text-center">
                        <p className="text-xs text-muted-foreground">Croissance</p>
                        <p className="text-lg font-bold text-primary">{aiInsights.predictions.user_growth}</p>
                      </div>
                    )}
                    {aiInsights.predictions.engagement_trend && (
                      <div className="p-3 rounded-lg bg-info/10 text-center">
                        <p className="text-xs text-muted-foreground">Tendance</p>
                        <p className="text-lg font-bold text-info capitalize">{aiInsights.predictions.engagement_trend === 'up' ? '📈 Hausse' : aiInsights.predictions.engagement_trend === 'down' ? '📉 Baisse' : '➡️ Stable'}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : !aiLoading ? (
              <p className="text-sm text-muted-foreground text-center py-6">Cliquez sur "Actualiser IA" pour générer l'analyse</p>
            ) : (
              <div className="flex items-center justify-center py-8 gap-3">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <p className="text-sm text-muted-foreground">L'IA analyse la plateforme...</p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Growth */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="glass-card">
            <CardHeader><CardTitle className="font-display text-base flex items-center gap-2"><Users className="h-5 w-5 text-primary" />Croissance Utilisateurs</CardTitle></CardHeader>
            <CardContent>
              {userGrowth.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart data={userGrowth}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="name" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                    <Area type="monotone" dataKey="total" name="Total" fill="hsl(var(--primary) / 0.2)" stroke="hsl(var(--primary))" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : <p className="text-sm text-muted-foreground text-center py-10">Pas encore de données</p>}
            </CardContent>
          </Card>
        </motion.div>

        {/* Consumption Distribution */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <Card className="glass-card">
            <CardHeader><CardTitle className="font-display text-base flex items-center gap-2"><BarChart3 className="h-5 w-5 text-eco" />Répartition Consommation</CardTitle></CardHeader>
            <CardContent>
              {consumptionByType.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie data={consumptionByType} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={90} innerRadius={50} paddingAngle={4}>
                      {consumptionByType.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '8px' }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p className="text-sm text-muted-foreground text-center py-10">Pas encore de données</p>}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Monthly Trend */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
        <Card className="glass-card">
          <CardHeader><CardTitle className="font-display text-base flex items-center gap-2"><TrendingUp className="h-5 w-5 text-warning" />Tendance Mensuelle des Coûts</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyTrend}>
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
      </motion.div>
    </div>
  );
}
