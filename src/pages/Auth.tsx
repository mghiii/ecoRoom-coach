import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Leaf, Mail, Lock, User, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

export default function Auth() {
  const { user, role, loading, signIn, signUp } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="h-10 w-10 rounded-xl border-2 border-primary border-t-transparent animate-spin" />
    </div>
  );
  if (user && role) return <Navigate to={role === 'admin' ? '/admin' : '/dashboard'} replace />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (isLogin) {
        const { error } = await signIn(email, password);
        if (error) throw error;
        toast.success('Connexion réussie !');
      } else {
        if (!fullName.trim() || fullName.trim().length < 2) {
          toast.error('Veuillez entrer votre nom complet (minimum 2 caractères)');
          setSubmitting(false);
          return;
        }
        if (password.length < 6) {
          toast.error('Le mot de passe doit contenir au moins 6 caractères');
          setSubmitting(false);
          return;
        }
        const { error } = await signUp(email, password, fullName.trim());
        if (error) throw error;
        toast.success('Compte créé ! Vérifiez votre email pour confirmer votre inscription.');
      }
    } catch (err: any) {
      toast.error(err.message || 'Erreur de connexion');
    }
    setSubmitting(false);
  };

  return (
    <div className="flex min-h-screen">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-sidebar-background items-center justify-center p-16 relative overflow-hidden border-r border-sidebar-border/50">
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-20 left-20 w-80 h-80 rounded-full blur-3xl" style={{ backgroundColor: 'hsl(var(--primary) / 0.2)' }} />
          <div className="absolute bottom-20 right-20 w-96 h-96 rounded-full blur-3xl" style={{ backgroundColor: 'hsl(var(--accent) / 0.15)' }} />
        </div>
        <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }} className="relative z-10 text-center max-w-md">
          <div className="inline-flex items-center gap-3 mb-8">
            <div className="p-4 rounded-2xl bg-primary/20">
              <Leaf className="h-12 w-12 text-primary" />
            </div>
            <h1 className="text-4xl font-display font-bold text-sidebar-foreground tracking-tight">EcoHome Coach</h1>
          </div>
          <p className="text-lg text-sidebar-foreground/70 leading-relaxed">
            Transformez votre logement en un espace éco-responsable. Réduisez vos factures et votre empreinte carbone grâce à des conseils personnalisés par l'IA.
          </p>
          <div className="mt-14 grid grid-cols-3 gap-6 text-sidebar-foreground/80">
            <div className="text-center">
              <div className="text-3xl font-bold font-display text-primary">-30%</div>
              <div className="text-sm mt-1">sur vos factures</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold font-display text-primary">50+</div>
              <div className="text-sm mt-1">éco-gestes</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold font-display text-accent">IA</div>
              <div className="text-sm mt-1">personnalisée</div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-6 md:p-12 bg-background">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8 justify-center">
            <div className="p-2 rounded-xl bg-primary/10">
              <Leaf className="h-6 w-6 text-primary" />
            </div>
            <span className="text-2xl font-display font-bold tracking-tight">EcoHome Coach</span>
          </div>

          <Card className="card-soft border-0 shadow-soft-lg">
            <CardHeader className="text-center pb-4">
              <CardTitle className="text-2xl font-display tracking-tight">{isLogin ? 'Bon retour !' : 'Créer un compte'}</CardTitle>
              <CardDescription className="text-base">{isLogin ? 'Connectez-vous pour continuer' : 'Rejoignez la communauté éco-responsable'}</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <AnimatePresence mode="wait">
                  {!isLogin && (
                    <motion.div key="name" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                      <Label htmlFor="name">Nom complet <span className="text-destructive">*</span></Label>
                      <div className="relative mt-1">
                        <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input id="name" placeholder="Jean Dupont" value={fullName} onChange={e => setFullName(e.target.value)} className="pl-10" required minLength={2} />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Requis pour personnaliser votre expérience</p>
                    </motion.div>
                  )}
                </AnimatePresence>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input id="email" type="email" placeholder="vous@email.com" value={email} onChange={e => setEmail(e.target.value)} className="pl-10" required />
                  </div>
                </div>
                <div>
                  <Label htmlFor="password">Mot de passe</Label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input id="password" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} className="pl-10" required minLength={6} />
                  </div>
                  {!isLogin && <p className="text-xs text-muted-foreground mt-1">Minimum 6 caractères</p>}
                </div>
                <Button type="submit" className="w-full rounded-xl" disabled={submitting}>
                  {submitting ? <div className="h-4 w-4 rounded-full border-2 border-primary-foreground border-t-transparent animate-spin" /> : <>{isLogin ? 'Se connecter' : "S'inscrire"}<ArrowRight className="ml-2 h-4 w-4" /></>}
                </Button>
              </form>
              <div className="mt-6 text-center">
                <button onClick={() => setIsLogin(!isLogin)} className="text-sm text-primary hover:underline font-medium">
                  {isLogin ? "Pas de compte ? S'inscrire" : 'Déjà un compte ? Se connecter'}
                </button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
