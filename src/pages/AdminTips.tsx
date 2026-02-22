import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Pencil, Trash2, Search } from 'lucide-react';
import { toast } from 'sonner';

const emptyTip = { title: '', description: '', category: 'chauffage', frequency: '', impact_euros: 0, impact_kwh: 0, impact_water_liters: 0, why_important: '', difficulty: 'facile', steps: '[]', tags: '' };

export default function AdminTips() {
  const [tips, setTips] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [editTip, setEditTip] = useState<any>(null);
  const [form, setForm] = useState(emptyTip);
  const [open, setOpen] = useState(false);

  const load = async () => {
    const { data } = await supabase.from('tips').select('*').order('created_at', { ascending: false });
    setTips(data || []);
  };

  useEffect(() => { load(); }, []);

  const openEdit = (tip: any) => {
    setEditTip(tip);
    setForm({
      title: tip.title, description: tip.description, category: tip.category, frequency: tip.frequency || '',
      impact_euros: tip.impact_euros || 0, impact_kwh: tip.impact_kwh || 0, impact_water_liters: tip.impact_water_liters || 0,
      why_important: tip.why_important || '', difficulty: tip.difficulty || 'facile',
      steps: JSON.stringify(tip.steps || []), tags: (tip.tags || []).join(', '),
    });
    setOpen(true);
  };

  const openCreate = () => { setEditTip(null); setForm(emptyTip); setOpen(true); };

  const handleSave = async () => {
    const payload = {
      title: form.title, description: form.description, category: form.category, frequency: form.frequency,
      impact_euros: Number(form.impact_euros), impact_kwh: Number(form.impact_kwh), impact_water_liters: Number(form.impact_water_liters),
      why_important: form.why_important, difficulty: form.difficulty,
      steps: JSON.parse(form.steps || '[]'),
      tags: form.tags.split(',').map((t: string) => t.trim()).filter(Boolean),
    };
    if (editTip) {
      const { error } = await supabase.from('tips').update(payload).eq('id', editTip.id);
      if (error) { toast.error('Erreur'); return; }
      toast.success('Conseil modifié');
    } else {
      const { error } = await supabase.from('tips').insert(payload);
      if (error) { toast.error('Erreur: ' + error.message); return; }
      toast.success('Conseil ajouté');
    }
    setOpen(false);
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer ce conseil ?')) return;
    await supabase.from('tips').delete().eq('id', id);
    toast.success('Conseil supprimé');
    load();
  };

  const filtered = tips.filter(t => t.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-display font-bold">Gestion des Conseils 💡</h1>
        <Button onClick={openCreate}><Plus className="h-4 w-4 mr-2" />Ajouter</Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
      </div>

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Titre</TableHead>
              <TableHead>Catégorie</TableHead>
              <TableHead>Difficulté</TableHead>
              <TableHead>Impact €</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(tip => (
              <TableRow key={tip.id}>
                <TableCell className="font-medium">{tip.title}</TableCell>
                <TableCell><Badge variant="secondary">{tip.category}</Badge></TableCell>
                <TableCell>{tip.difficulty}</TableCell>
                <TableCell>{tip.impact_euros}€</TableCell>
                <TableCell className="text-right space-x-1">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(tip)}><Pencil className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(tip.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="font-display">{editTip ? 'Modifier le conseil' : 'Nouveau conseil'}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div><Label>Titre</Label><Input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} /></div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Catégorie</Label>
                <Select value={form.category} onValueChange={v => setForm(p => ({ ...p, category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="chauffage">Chauffage</SelectItem>
                    <SelectItem value="eau">Eau</SelectItem>
                    <SelectItem value="electricite">Électricité</SelectItem>
                    <SelectItem value="menage">Ménage</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Difficulté</Label>
                <Select value={form.difficulty} onValueChange={v => setForm(p => ({ ...p, difficulty: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="facile">Facile</SelectItem>
                    <SelectItem value="moyen">Moyen</SelectItem>
                    <SelectItem value="avancé">Avancé</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div><Label>Fréquence</Label><Input value={form.frequency} onChange={e => setForm(p => ({ ...p, frequency: e.target.value }))} placeholder="quotidien, mensuel..." /></div>
            <div className="grid grid-cols-3 gap-4">
              <div><Label>Impact (€/an)</Label><Input type="number" value={form.impact_euros} onChange={e => setForm(p => ({ ...p, impact_euros: Number(e.target.value) }))} /></div>
              <div><Label>Impact (kWh/an)</Label><Input type="number" value={form.impact_kwh} onChange={e => setForm(p => ({ ...p, impact_kwh: Number(e.target.value) }))} /></div>
              <div><Label>Impact (L eau/an)</Label><Input type="number" value={form.impact_water_liters} onChange={e => setForm(p => ({ ...p, impact_water_liters: Number(e.target.value) }))} /></div>
            </div>
            <div><Label>Pourquoi c'est important</Label><Textarea value={form.why_important} onChange={e => setForm(p => ({ ...p, why_important: e.target.value }))} /></div>
            <div><Label>Étapes (JSON)</Label><Textarea value={form.steps} onChange={e => setForm(p => ({ ...p, steps: e.target.value }))} placeholder='["Étape 1", "Étape 2"]' /></div>
            <div><Label>Tags (séparés par virgule)</Label><Input value={form.tags} onChange={e => setForm(p => ({ ...p, tags: e.target.value }))} /></div>
            <Button onClick={handleSave} className="w-full">{editTip ? 'Sauvegarder' : 'Créer'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
