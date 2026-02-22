import { useState } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Download, FileText, Zap, Home, ClipboardList, Loader2, Table2, TrendingUp, Shield } from 'lucide-react';
import { toast } from 'sonner';
import jsPDF from 'jspdf';

export default function ExportData() {
  const { user } = useAuth();
  const [exporting, setExporting] = useState<string | null>(null);

  const addPdfHeader = (doc: any, title: string) => {
    // Header bar
    doc.setFillColor(34, 197, 94);
    doc.rect(0, 0, 210, 35, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(255, 255, 255);
    doc.text(title, 15, 22);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`EcoHome Coach · Généré le ${new Date().toLocaleDateString('fr-FR')}`, 15, 30);
    doc.setTextColor(0, 0, 0);
    return 45;
  };

  const addPdfFooter = (doc: any, page: number) => {
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(`EcoHome Coach — Page ${page}`, 105, 290, { align: 'center' });
    doc.setTextColor(0, 0, 0);
  };

  const exportConsumptions = async (format: 'pdf' | 'csv') => {
    if (!user) return;
    setExporting('consumptions');
    const { data } = await supabase.from('consumptions').select('*').eq('user_id', user.id).order('period_year', { ascending: true }).order('period_month', { ascending: true });
    if (!data || data.length === 0) { toast.error('Aucune donnée à exporter'); setExporting(null); return; }

    if (format === 'csv') {
      const headers = 'Type,Mois,Année,Quantité,Unité,Coût (€)\n';
      const rows = data.map(c => `${c.type},${c.period_month},${c.period_year},${c.amount},${c.unit},${c.cost}`).join('\n');
      downloadFile(headers + rows, 'consommations-ecohome.csv', 'text/csv');
      toast.success('CSV exporté !');
      setExporting(null);
      return;
    }

    const doc = new jsPDF();
    let y = addPdfHeader(doc, 'Mes Consommations');
    let page = 1;

    // Table header
    doc.setFillColor(240, 240, 240);
    doc.rect(10, y - 5, 190, 8, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.text('Type', 15, y);
    doc.text('Période', 55, y);
    doc.text('Quantité', 95, y);
    doc.text('Coût (€)', 140, y);
    y += 10;
    doc.setFont('helvetica', 'normal');

    let totalCost = 0;
    data.forEach((c, i) => {
      if (y > 275) { addPdfFooter(doc, page); doc.addPage(); page++; y = 20; }
      if (i % 2 === 0) { doc.setFillColor(248, 250, 252); doc.rect(10, y - 4, 190, 7, 'F'); }
      doc.setFontSize(9);
      doc.text(c.type, 15, y);
      doc.text(`${String(c.period_month).padStart(2, '0')}/${c.period_year}`, 55, y);
      doc.text(`${c.amount} ${c.unit}`, 95, y);
      doc.text(`${c.cost}€`, 140, y);
      totalCost += Number(c.cost);
      y += 7;
    });

    // Total
    y += 5;
    doc.setFillColor(34, 197, 94);
    doc.rect(10, y - 5, 190, 10, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`Total: ${totalCost.toFixed(2)}€`, 15, y + 1);
    doc.setTextColor(0, 0, 0);

    addPdfFooter(doc, page);
    doc.save('consommations-ecohome.pdf');
    toast.success('PDF exporté !');
    setExporting(null);
  };

  const exportAudits = async () => {
    if (!user) return;
    setExporting('audits');
    const { data } = await supabase.from('housing_audits').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    if (!data || data.length === 0) { toast.error('Aucun audit à exporter'); setExporting(null); return; }

    const doc = new jsPDF();
    let y = addPdfHeader(doc, 'Mes Audits Énergétiques');
    let page = 1;

    data.forEach((audit, i) => {
      if (y > 240) { addPdfFooter(doc, page); doc.addPage(); page++; y = 20; }
      
      // Audit card
      doc.setDrawColor(34, 197, 94);
      doc.setLineWidth(0.5);
      doc.roundedRect(10, y - 3, 190, 8, 2, 2, 'S');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(34, 197, 94);
      doc.text(`Audit #${i + 1}: ${audit.label}`, 15, y + 2);
      doc.setTextColor(0, 0, 0);
      y += 12;
      
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(120, 120, 120);
      doc.text(`Date: ${new Date(audit.created_at).toLocaleDateString('fr-FR')}`, 15, y);
      doc.setTextColor(0, 0, 0);
      y += 8;

      const scores = audit.scores as Record<string, number> | null;
      if (scores) {
        Object.entries(scores).forEach(([key, val]) => {
          // Score bar
          doc.setFillColor(240, 240, 240);
          doc.roundedRect(20, y - 3.5, 100, 5, 1, 1, 'F');
          const barWidth = Math.min(val, 100);
          const green = barWidth > 60 ? [34, 197, 94] : barWidth > 30 ? [251, 191, 36] : [239, 68, 68];
          doc.setFillColor(green[0], green[1], green[2]);
          doc.roundedRect(20, y - 3.5, barWidth, 5, 1, 1, 'F');
          doc.setFontSize(8);
          doc.text(`${key}`, 15, y + 5);
          doc.text(`${val}/100`, 125, y);
          y += 9;
        });
      }
      y += 5;
    });

    addPdfFooter(doc, page);
    doc.save('audits-ecohome.pdf');
    toast.success('PDF exporté !');
    setExporting(null);
  };

  const exportProfile = async () => {
    if (!user) return;
    setExporting('profile');
    const [{ data: profile }, { data: housing }] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', user.id).single(),
      supabase.from('housing_profiles').select('*').eq('user_id', user.id).maybeSingle(),
    ]);

    const doc = new jsPDF();
    let y = addPdfHeader(doc, 'Mon Profil & Logement');

    // Profile section
    doc.setFillColor(240, 247, 255);
    doc.roundedRect(10, y - 5, 190, 35, 3, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('👤 Profil utilisateur', 15, y + 2);
    y += 12;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Nom: ${profile?.full_name || 'N/A'}`, 20, y);
    y += 7;
    doc.text(`Email: ${user.email}`, 20, y);
    y += 15;

    if (housing) {
      doc.setFillColor(240, 255, 244);
      doc.roundedRect(10, y - 5, 190, 50, 3, 3, 'F');
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('🏠 Logement', 15, y + 2);
      y += 12;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      const fields = [
        ['Type', housing.housing_type],
        ['Surface', `${housing.surface_m2 || 'N/A'} m²`],
        ['Chauffage', housing.heating_type],
        ['Occupants', housing.num_occupants],
        ['Isolation', housing.insulation_quality],
      ];
      fields.forEach(([label, val]) => {
        doc.setFont('helvetica', 'bold');
        doc.text(`${label}:`, 20, y);
        doc.setFont('helvetica', 'normal');
        doc.text(`${val || 'N/A'}`, 55, y);
        y += 7;
      });
    }

    addPdfFooter(doc, 1);
    doc.save('profil-ecohome.pdf');
    toast.success('PDF exporté !');
    setExporting(null);
  };

  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob(['\uFEFF' + content], { type: `${type};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportEvolutionCSV = async () => {
    if (!user) return;
    setExporting('evolution');
    const { data } = await supabase.from('consumptions').select('*').eq('user_id', user.id).order('period_year').order('period_month');
    if (!data || data.length === 0) { toast.error('Aucune donnée'); setExporting(null); return; }

    // Group by period and type for evolution
    const periods = new Map<string, Record<string, number>>();
    const types = new Set<string>();
    data.forEach(c => {
      const key = `${String(c.period_month).padStart(2, '0')}/${c.period_year}`;
      types.add(c.type);
      if (!periods.has(key)) periods.set(key, {});
      periods.get(key)![c.type] = (periods.get(key)![c.type] || 0) + Number(c.cost);
    });

    const typeArr = Array.from(types);
    const header = `Période,${typeArr.join(',')},Total\n`;
    const rows = Array.from(periods.entries()).map(([period, costs]) => {
      const vals = typeArr.map(t => costs[t]?.toFixed(2) || '0');
      const total = typeArr.reduce((s, t) => s + (costs[t] || 0), 0);
      return `${period},${vals.join(',')},${total.toFixed(2)}`;
    }).join('\n');

    downloadFile(header + rows, 'evolution-ecohome.csv', 'text/csv');
    toast.success('CSV évolution exporté !');
    setExporting(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-3 gradient-primary rounded-2xl">
          <Download className="h-8 w-8 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-3xl font-display font-bold">Exporter mes données</h1>
          <p className="text-muted-foreground">Téléchargez vos données en PDF ou CSV — conformément au RGPD</p>
        </div>
      </div>

      <Tabs defaultValue="pdf" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="pdf" className="gap-2"><FileText className="h-4 w-4" />Rapports PDF</TabsTrigger>
          <TabsTrigger value="csv" className="gap-2"><Table2 className="h-4 w-4" />Données CSV</TabsTrigger>
        </TabsList>

        <TabsContent value="pdf">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { id: 'consumptions', icon: Zap, title: 'Consommations', desc: 'Historique complet avec tableau stylisé et totaux', action: () => exportConsumptions('pdf'), gradient: 'from-primary/10 to-primary/5', iconColor: 'text-primary', borderColor: 'hover:border-primary/30' },
              { id: 'audits', icon: ClipboardList, title: 'Audits énergétiques', desc: 'Scores avec barres visuelles et recommandations', action: exportAudits, gradient: 'from-accent/10 to-accent/5', iconColor: 'text-accent', borderColor: 'hover:border-accent/30' },
              { id: 'profile', icon: Home, title: 'Profil & Logement', desc: 'Informations personnelles et détails du logement', action: exportProfile, gradient: 'from-eco/10 to-eco/5', iconColor: 'text-eco', borderColor: 'hover:border-eco/30' },
            ].map((exp, i) => (
              <motion.div key={exp.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
                <Card className={`glass-card border-2 border-transparent ${exp.borderColor} transition-all hover:shadow-lg h-full`}>
                  <CardContent className="p-6 flex flex-col h-full">
                    <div className={`p-4 rounded-2xl bg-gradient-to-br ${exp.gradient} w-fit mb-4`}>
                      <exp.icon className={`h-7 w-7 ${exp.iconColor}`} />
                    </div>
                    <h3 className="font-display font-bold text-lg mb-1">{exp.title}</h3>
                    <p className="text-sm text-muted-foreground flex-1 mb-4">{exp.desc}</p>
                    <Button onClick={exp.action} disabled={exporting !== null} className="w-full" variant="outline">
                      {exporting === exp.id ? (
                        <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Génération...</>
                      ) : (
                        <><FileText className="h-4 w-4 mr-2" />Télécharger PDF</>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="csv">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="glass-card border-2 border-transparent hover:border-primary/30 transition-all hover:shadow-lg h-full">
                <CardContent className="p-6 flex flex-col h-full">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 w-fit mb-4">
                    <Table2 className="h-7 w-7 text-primary" />
                  </div>
                  <h3 className="font-display font-bold text-lg mb-1">Consommations brutes</h3>
                  <p className="text-sm text-muted-foreground flex-1 mb-4">Toutes vos consommations dans un fichier CSV compatible Excel</p>
                  <Button onClick={() => exportConsumptions('csv')} disabled={exporting !== null} variant="outline" className="w-full">
                    {exporting === 'consumptions' ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Export...</> : <><Table2 className="h-4 w-4 mr-2" />Télécharger CSV</>}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <Card className="glass-card border-2 border-transparent hover:border-eco/30 transition-all hover:shadow-lg h-full">
                <CardContent className="p-6 flex flex-col h-full">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-eco/10 to-eco/5 w-fit mb-4">
                    <TrendingUp className="h-7 w-7 text-eco" />
                  </div>
                  <h3 className="font-display font-bold text-lg mb-1">Évolution mensuelle</h3>
                  <p className="text-sm text-muted-foreground flex-1 mb-4">Tableau croisé période × type pour graphiques Excel</p>
                  <Button onClick={exportEvolutionCSV} disabled={exporting !== null} variant="outline" className="w-full">
                    {exporting === 'evolution' ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Export...</> : <><TrendingUp className="h-4 w-4 mr-2" />Télécharger CSV</>}
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </TabsContent>
      </Tabs>

      <Card className="glass-card border-2 border-eco/20">
        <CardContent className="py-5 flex items-center gap-3 justify-center">
          <Shield className="h-5 w-5 text-eco" />
          <p className="text-sm text-muted-foreground">
            Vos données vous appartiennent. Exportez-les à tout moment conformément au <span className="font-semibold text-foreground">RGPD</span>.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
