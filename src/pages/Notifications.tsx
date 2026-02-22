import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, Check, Trash2, CheckCheck } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Notifications() {
  const { user } = useAuth();
  const [notifs, setNotifs] = useState<any[]>([]);

  const load = async () => {
    if (!user) return;
    const { data } = await supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
    setNotifs(data || []);
  };

  useEffect(() => { load(); }, [user]);

  // Realtime subscription
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel('user-notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, (payload) => {
        setNotifs(prev => [payload.new as any, ...prev]);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const markRead = async (id: string) => {
    await supabase.from('notifications').update({ read: true }).eq('id', id);
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const markAllRead = async () => {
    if (!user) return;
    await supabase.from('notifications').update({ read: true }).eq('user_id', user.id).eq('read', false);
    setNotifs(prev => prev.map(n => ({ ...n, read: true })));
  };

  const deleteNotif = async (id: string) => {
    await supabase.from('notifications').delete().eq('id', id);
    setNotifs(prev => prev.filter(n => n.id !== id));
  };

  const unreadCount = notifs.filter(n => !n.read).length;

  const typeColors: Record<string, string> = {
    challenge: 'bg-warning/10 text-warning',
    tip: 'bg-eco/10 text-eco',
    alert: 'bg-destructive/10 text-destructive',
    reminder: 'bg-primary/10 text-primary',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-display font-bold">Notifications 🔔</h1>
          {unreadCount > 0 && <Badge className="gradient-primary border-0">{unreadCount} non lues</Badge>}
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4 mr-2" />Tout marquer lu
          </Button>
        )}
      </div>

      {notifs.length === 0 ? (
        <Card><CardContent className="p-12 text-center text-muted-foreground"><Bell className="h-12 w-12 mx-auto mb-4 opacity-50" /><p>Aucune notification pour le moment</p></CardContent></Card>
      ) : (
        <div className="space-y-3">
          {notifs.map((n, i) => (
            <motion.div key={n.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i * 0.03, 0.3) }}>
              <Card className={`transition-all ${n.read ? 'opacity-60' : 'border-primary/20 shadow-sm'}`}>
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`h-2.5 w-2.5 rounded-full flex-shrink-0 ${n.read ? 'bg-muted-foreground/30' : 'bg-primary animate-pulse'}`} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-sm">{n.title}</p>
                        {n.type && <Badge variant="outline" className={`text-[10px] ${typeColors[n.type] || ''}`}>{n.type}</Badge>}
                      </div>
                      <p className="text-sm text-muted-foreground truncate">{n.message}</p>
                      <p className="text-xs text-muted-foreground/60 mt-1">{new Date(n.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    {!n.read && <Button variant="ghost" size="icon" onClick={() => markRead(n.id)}><Check className="h-4 w-4" /></Button>}
                    <Button variant="ghost" size="icon" onClick={() => deleteNotif(n.id)}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
