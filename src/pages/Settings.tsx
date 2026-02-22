import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useTheme } from '@/hooks/useTheme';
import { useLanguage } from '@/hooks/useLanguage';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Home, Save, Shield, Flame, Thermometer, Users, Palette, Globe, Bell, Moon, Sun, LogOut, Camera, Lock, Trash2, Eye, EyeOff, Award, Star, Loader2, ImageOff } from 'lucide-react';
import { toast } from 'sonner';
import { ALL_BADGES, getUnlockedBadges, getLevelFromActions, type BadgeStats } from '@/lib/badges';

export default function Settings() {
  const { user, signOut } = useAuth();
  const { theme, toggle } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const [profile, setProfile] = useState<any>(null);
  const [housing, setHousing] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState({ email: true, aiAlerts: true, weekly: false });
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarDeleting, setAvatarDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [badgeStats, setBadgeStats] = useState<BadgeStats | null>(null);

  // Password change
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [passwords, setPasswords] = useState({ current: '', new: '', confirm: '' });
  const [showPassword, setShowPassword] = useState(false);

  // Delete account
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');

  useEffect(() => {
    if (!user) return;
    loadAll();
  }, [user]);

  const loadAll = async () => {
    if (!user) return;
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;

    const [{ data: p }, { data: h }, { data: actions }, { data: coloc }, { data: colocGroups }, { data: consumptions }] = await Promise.all([
      supabase.from('profiles').select('*').eq('user_id', user.id).single(),
      supabase.from('housing_profiles').select('*').eq('user_id', user.id).maybeSingle(),
      supabase.from('user_actions').select('*, tips(*)').eq('user_id', user.id),
      supabase.from('colocation_members').select('id').eq('user_id', user.id).limit(1),
      supabase.from('colocation_groups').select('id').eq('created_by', user.id).limit(1),
      supabase.from('consumptions').select('id').eq('user_id', user.id),
    ]);
    setProfile(p);
    setHousing(h);

    const completed = actions?.filter((a: any) => a.completed) || [];
    const monthlyCompleted = completed.filter((a: any) => a.completed_at && a.completed_at >= monthStart);
    let euros = 0, kwh = 0, water = 0;
    const cats: Set<string> = new Set();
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
      hasHousingProfile: !!h?.onboarding_completed,
    });
  };

  const saveProfile = async () => {
    if (!user || !profile) return;
    setSaving(true);
    await supabase.from('profiles').update({ full_name: profile.full_name, avatar_url: profile.avatar_url }).eq('user_id', user.id);
    toast.success(t('settings.profileUpdated'));
    setSaving(false);
  };

  const saveHousing = async () => {
    if (!user || !housing) return;
    setSaving(true);
    await supabase.from('housing_profiles').update({
      housing_type: housing.housing_type,
      surface_m2: housing.surface_m2,
      heating_type: housing.heating_type,
      num_occupants: housing.num_occupants,
      insulation_quality: housing.insulation_quality,
    }).eq('user_id', user.id);
    toast.success(t('settings.housingUpdated'));
    setSaving(false);
  };

  const uploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (file.size > 5 * 1024 * 1024) { toast.error('Image trop grande (max 5 Mo)'); return; }
    setAvatarUploading(true);
    const ext = file.name.split('.').pop();
    const path = `${user.id}/avatar.${ext}`;
    const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true });
    if (error) { toast.error('Erreur upload: ' + error.message); setAvatarUploading(false); return; }
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path);
    // Add cache buster
    const urlWithCacheBust = `${publicUrl}?t=${Date.now()}`;
    await supabase.from('profiles').update({ avatar_url: urlWithCacheBust }).eq('user_id', user.id);
    setProfile((p: any) => ({ ...p, avatar_url: urlWithCacheBust }));
    toast.success('Photo mise à jour !');
    setAvatarUploading(false);
  };

  const deleteAvatar = async () => {
    if (!user) return;
    setAvatarDeleting(true);
    // Try to remove files from storage
    const { data: files } = await supabase.storage.from('avatars').list(user.id);
    if (files && files.length > 0) {
      await supabase.storage.from('avatars').remove(files.map(f => `${user.id}/${f.name}`));
    }
    await supabase.from('profiles').update({ avatar_url: null }).eq('user_id', user.id);
    setProfile((p: any) => ({ ...p, avatar_url: null }));
    toast.success('Photo supprimée');
    setAvatarDeleting(false);
  };

  const changePassword = async () => {
    if (passwords.new !== passwords.confirm) { toast.error('Les mots de passe ne correspondent pas'); return; }
    if (passwords.new.length < 6) { toast.error('Minimum 6 caractères'); return; }
    const { error } = await supabase.auth.updateUser({ password: passwords.new });
    if (error) { toast.error(error.message); return; }
    toast.success('Mot de passe modifié !');
    setShowPasswordDialog(false);
    setPasswords({ current: '', new: '', confirm: '' });
  };

  const deleteAccount = async () => {
    if (deleteConfirm !== 'SUPPRIMER') { toast.error('Tapez SUPPRIMER pour confirmer'); return; }
    await signOut();
    toast.success('Compte déconnecté. Contactez le support pour la suppression définitive.');
    setShowDeleteDialog(false);
  };

  const housingTypes = ['Appartement', 'Maison', 'Studio', 'Colocation'];
  const heatingTypes = ['Électrique', 'Gaz', 'Fioul', 'Pompe à chaleur', 'Bois'];
  const insulationOpts = ['Bonne', 'Moyenne', 'Mauvaise', 'Je ne sais pas'];
  const sectionDelay = (i: number) => ({ delay: i * 0.08 });

  const unlockedBadges = badgeStats ? getUnlockedBadges(badgeStats) : [];
  const level = badgeStats ? getLevelFromActions(badgeStats.completedActions) : null;

  return (
    <div className="space-y-6 w-full">
      <div>
        <h1 className="text-3xl font-display font-bold">{t('settings.title')}</h1>
        <p className="text-muted-foreground mt-1">{t('settings.subtitle')}</p>
      </div>

      {/* Profile Card */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={sectionDelay(0)}>
        <Card className="glass-card overflow-hidden">
          <div className="h-24 gradient-primary relative">
            {level && (
              <div className="absolute bottom-3 right-4 flex items-center gap-1.5 bg-background/20 backdrop-blur-sm px-3 py-1 rounded-full">
                {Array.from({ length: level.stars }).map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                ))}
                <span className="text-xs font-medium text-primary-foreground ml-1">{level.name}</span>
              </div>
            )}
          </div>
          <CardContent className="relative pt-0 -mt-12 space-y-4">
            <div className="flex items-end gap-4">
              <div className="relative group">
                {profile?.avatar_url ? (
                  <img src={profile.avatar_url} alt="Avatar" className="h-24 w-24 rounded-2xl border-4 border-background object-cover shadow-lg" />
                ) : (
                  <div className="h-24 w-24 rounded-2xl border-4 border-background gradient-primary flex items-center justify-center text-primary-foreground text-3xl font-bold shadow-lg">
                    {(profile?.full_name || '?')[0]?.toUpperCase()}
                  </div>
                )}
                <div className="absolute inset-0 rounded-2xl bg-foreground/0 group-hover:bg-foreground/40 transition-colors flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                  <button onClick={() => fileInputRef.current?.click()} disabled={avatarUploading} className="p-1.5 bg-background/80 rounded-lg">
                    {avatarUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
                  </button>
                  {profile?.avatar_url && (
                    <button onClick={deleteAvatar} disabled={avatarDeleting} className="p-1.5 bg-destructive/80 rounded-lg">
                      {avatarDeleting ? <Loader2 className="h-4 w-4 animate-spin text-destructive-foreground" /> : <ImageOff className="h-4 w-4 text-destructive-foreground" />}
                    </button>
                  )}
                </div>
                <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={uploadAvatar} />
              </div>
              <div className="pb-1 flex-1">
                <p className="font-display font-semibold text-lg">{profile?.full_name || t('settings.user')}</p>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge variant="secondary">{t('settings.activeMember')}</Badge>
                  {unlockedBadges.length > 0 && (
                    <Badge variant="secondary" className="bg-eco/10 text-eco border-eco/20">
                      <Award className="h-3 w-3 mr-1" />{unlockedBadges.length} badges
                    </Badge>
                  )}
                </div>
              </div>
            </div>
            <Separator />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label>{t('settings.fullName')}</Label>
                <Input value={profile?.full_name || ''} onChange={e => setProfile((p: any) => ({ ...p, full_name: e.target.value }))} />
              </div>
              <div>
                <Label>{t('settings.email')}</Label>
                <Input value={user?.email || ''} disabled className="opacity-60" />
              </div>
            </div>
            <Button onClick={saveProfile} disabled={saving} className="gradient-primary text-primary-foreground">
              <Save className="h-4 w-4 mr-2" />{t('settings.saveProfile')}
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {/* Badges & Rewards */}
      {unlockedBadges.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={sectionDelay(1)}>
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2">
                <div className="p-2 bg-eco/10 rounded-xl"><Award className="h-5 w-5 text-eco" /></div>
                Mes Récompenses ({unlockedBadges.length}/{ALL_BADGES.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {ALL_BADGES.map(b => {
                  const unlocked = unlockedBadges.some(u => u.id === b.id);
                  return (
                    <div key={b.id} className={`p-3 rounded-xl text-center border-2 transition-all ${unlocked ? 'border-eco/40 bg-eco/5' : 'border-border opacity-30 grayscale'}`}>
                      <p className="text-2xl mb-1">{b.emoji}</p>
                      <p className="text-xs font-semibold">{b.name}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{b.desc}</p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Appearance & Language */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={sectionDelay(2)}>
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <div className="p-2 bg-accent/20 rounded-xl"><Palette className="h-5 w-5 text-accent" /></div>
              {t('settings.preferences')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {theme === 'dark' ? <Moon className="h-5 w-5 text-primary" /> : <Sun className="h-5 w-5 text-primary" />}
                <div>
                  <p className="font-medium text-sm">{t('settings.theme')}</p>
                  <p className="text-xs text-muted-foreground">{theme === 'dark' ? t('settings.dark') : t('settings.light')}</p>
                </div>
              </div>
              <Switch checked={theme === 'dark'} onCheckedChange={toggle} />
            </div>
            <Separator />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Globe className="h-5 w-5 text-primary" />
                <div>
                  <p className="font-medium text-sm">{t('settings.language')}</p>
                  <p className="text-xs text-muted-foreground">{lang === 'fr' ? t('settings.french') : t('settings.english')}</p>
                </div>
              </div>
              <div className="flex gap-1 bg-muted rounded-lg p-1">
                <button onClick={() => setLang('fr')} className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${lang === 'fr' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                  🇫🇷 FR
                </button>
                <button onClick={() => setLang('en')} className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${lang === 'en' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                  🇬🇧 EN
                </button>
              </div>
            </div>
            <Separator />
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-2">
                <Bell className="h-5 w-5 text-primary" />
                <p className="font-medium text-sm">{t('settings.notifications')}</p>
              </div>
              {[
                { key: 'email' as const, label: t('settings.emailNotifs') },
                { key: 'aiAlerts' as const, label: t('settings.aiAlerts') },
                { key: 'weekly' as const, label: t('settings.weeklyReport') },
              ].map(item => (
                <div key={item.key} className="flex items-center justify-between pl-8">
                  <span className="text-sm text-muted-foreground">{item.label}</span>
                  <Switch checked={notifPrefs[item.key]} onCheckedChange={v => setNotifPrefs(prev => ({ ...prev, [item.key]: v }))} />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Housing Card */}
      {housing && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={sectionDelay(3)}>
          <Card className="glass-card overflow-hidden">
            <div className="h-3 bg-gradient-to-r from-eco to-eco/50" />
            <CardHeader>
              <CardTitle className="font-display flex items-center gap-2">
                <div className="p-2 bg-eco/10 rounded-xl"><Home className="h-5 w-5 text-eco" /></div>
                {t('settings.housing')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Quick stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { icon: '🏠', label: 'Type', value: housing?.housing_type || '—' },
                  { icon: '📐', label: 'Surface', value: housing?.surface_m2 ? `${housing.surface_m2} m²` : '—' },
                  { icon: '🔥', label: 'Chauffage', value: housing?.heating_type || '—' },
                  { icon: '👥', label: 'Occupants', value: housing?.num_occupants || '—' },
                ].map(s => (
                  <div key={s.label} className="p-3 rounded-xl bg-muted/50 border border-border text-center">
                    <p className="text-xl mb-1">{s.icon}</p>
                    <p className="text-sm font-bold">{s.value}</p>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>

              <Separator />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5"><Home className="h-3.5 w-3.5 text-eco" />{t('settings.housingType')}</Label>
                  <Select value={housing?.housing_type || ''} onValueChange={v => setHousing((h: any) => ({ ...h, housing_type: v }))}>
                    <SelectTrigger><SelectValue placeholder={t('settings.select')} /></SelectTrigger>
                    <SelectContent>{housingTypes.map(tp => <SelectItem key={tp} value={tp}>{tp}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5">📐 Surface (m²)</Label>
                  <Input type="number" value={housing?.surface_m2 || ''} onChange={e => setHousing((h: any) => ({ ...h, surface_m2: parseInt(e.target.value) || null }))} min={1} placeholder="Ex: 65" />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5"><Flame className="h-3.5 w-3.5 text-destructive" />{t('settings.heatingType')}</Label>
                  <Select value={housing?.heating_type || ''} onValueChange={v => setHousing((h: any) => ({ ...h, heating_type: v }))}>
                    <SelectTrigger><SelectValue placeholder={t('settings.select')} /></SelectTrigger>
                    <SelectContent>{heatingTypes.map(tp => <SelectItem key={tp} value={tp}>{tp}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-primary" />{t('settings.occupants')}</Label>
                  <Input type="number" value={housing?.num_occupants || ''} onChange={e => setHousing((h: any) => ({ ...h, num_occupants: parseInt(e.target.value) || 1 }))} min={1} />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label className="flex items-center gap-1.5"><Thermometer className="h-3.5 w-3.5 text-warning" />{t('settings.insulation')}</Label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {insulationOpts.map(opt => (
                      <button
                        key={opt}
                        onClick={() => setHousing((h: any) => ({ ...h, insulation_quality: opt }))}
                        className={`p-3 rounded-xl border-2 text-sm font-medium transition-all ${housing?.insulation_quality === opt ? 'border-eco bg-eco/10 text-eco' : 'border-border hover:border-muted-foreground/30'}`}
                      >
                        {opt === 'Bonne' ? '✅' : opt === 'Moyenne' ? '⚠️' : opt === 'Mauvaise' ? '❌' : '❓'} {opt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <Button onClick={saveHousing} disabled={saving} className="gradient-primary text-primary-foreground w-full md:w-auto">
                <Save className="h-4 w-4 mr-2" />{t('settings.saveHousing')}
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Security */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={sectionDelay(4)}>
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="font-display flex items-center gap-2">
              <div className="p-2 bg-primary/10 rounded-xl"><Shield className="h-5 w-5 text-primary" /></div>
              {t('settings.security')}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <Button variant="outline" onClick={() => setShowPasswordDialog(true)}>
                <Lock className="h-4 w-4 mr-2" />Changer le mot de passe
              </Button>
              <Button variant="destructive" onClick={signOut}>
                <LogOut className="h-4 w-4 mr-2" />{t('settings.signout')}
              </Button>
            </div>
            <Separator />
            <div>
              <p className="text-sm font-medium text-destructive mb-2">{t('settings.dangerZone')}</p>
              <Button variant="outline" className="border-destructive/50 text-destructive hover:bg-destructive/10" onClick={() => setShowDeleteDialog(true)}>
                <Trash2 className="h-4 w-4 mr-2" />{t('settings.deleteAccount')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Change Password Dialog */}
      <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Changer le mot de passe</DialogTitle>
            <DialogDescription>Entrez votre nouveau mot de passe (min. 6 caractères)</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="relative">
              <Label>Nouveau mot de passe</Label>
              <Input type={showPassword ? 'text' : 'password'} value={passwords.new} onChange={e => setPasswords(p => ({ ...p, new: e.target.value }))} />
              <button type="button" className="absolute right-3 top-8" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff className="h-4 w-4 text-muted-foreground" /> : <Eye className="h-4 w-4 text-muted-foreground" />}
              </button>
            </div>
            <div>
              <Label>Confirmer le mot de passe</Label>
              <Input type="password" value={passwords.confirm} onChange={e => setPasswords(p => ({ ...p, confirm: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowPasswordDialog(false)}>Annuler</Button>
            <Button onClick={changePassword}>Confirmer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Account Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Supprimer le compte</DialogTitle>
            <DialogDescription>Cette action est irréversible. Tapez SUPPRIMER pour confirmer.</DialogDescription>
          </DialogHeader>
          <Input value={deleteConfirm} onChange={e => setDeleteConfirm(e.target.value)} placeholder="SUPPRIMER" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>Annuler</Button>
            <Button variant="destructive" onClick={deleteAccount} disabled={deleteConfirm !== 'SUPPRIMER'}>Supprimer définitivement</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
