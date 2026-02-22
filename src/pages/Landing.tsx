import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Leaf, Zap, Droplets, TrendingDown, Bot, Users, Shield, BarChart3, ChevronRight, Star, ArrowRight, Flame, Target, Home, Sparkles } from 'lucide-react';
import ecoLogo from '@/assets/ecohome-logo.png';
import promoVideo from '@/assets/ecohome-promo.mp4';

const features = [
  { icon: Bot, title: 'Coach IA Personnel', desc: "Un assistant intelligent qui analyse votre logement et propose des actions sur-mesure pour réduire vos factures.", color: 'text-primary' },
  { icon: BarChart3, title: 'Suivi en Temps Réel', desc: "Visualisez vos consommations d'énergie et d'eau avec des graphiques interactifs et des prédictions IA.", color: 'text-primary' },
  { icon: Zap, title: 'Scan de Factures IA', desc: "Photographiez vos factures, notre IA extrait automatiquement les données pour un suivi sans effort.", color: 'text-accent' },
  { icon: Users, title: 'Mode Colocation', desc: "Gérez les éco-gestes en groupe avec un leaderboard, des défis collectifs et un suivi partagé.", color: 'text-primary' },
  { icon: Target, title: 'Gamification', desc: "Gagnez des badges, relevez des défis écologiques et montez de niveau avec votre Éco-Score.", color: 'text-accent' },
  { icon: Sparkles, title: 'Prédictions Énergétiques', desc: "L'IA prédit vos futures consommations et vous alerte avant les pics de dépenses.", color: 'text-primary' },
];

const stats = [
  { value: '-30%', label: 'Sur vos factures', icon: TrendingDown },
  { value: '50+', label: 'Éco-gestes', icon: Leaf },
  { value: 'IA', label: 'Personnalisée', icon: Bot },
  { value: '24/7', label: 'Coach disponible', icon: Shield },
];

const testimonials = [
  { name: 'Marie L.', role: 'Appartement 3 pièces', text: "Grâce à EcoHome, j'ai réduit ma facture d'électricité de 25% en 3 mois. Le coach IA m'a donné des conseils que je n'aurais jamais trouvés seule !", rating: 5 },
  { name: 'Thomas R.', role: 'Colocation étudiante', text: "Le mode colocation est génial ! On a créé un vrai esprit d'équipe autour des éco-gestes. Le leaderboard motive tout le monde.", rating: 5 },
  { name: 'Sophie M.', role: 'Maison familiale', text: "Scanner les factures avec l'IA, c'est magique. Plus besoin de saisir les données à la main. L'analyse est super précise.", rating: 5 },
];

export default function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Navbar */}
      <nav className="fixed top-0 inset-x-0 z-50 bg-background/80 backdrop-blur-2xl border-b border-border/40">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary/10">
              <img src={ecoLogo} alt="EcoHome" className="h-8 w-8 rounded-lg" />
            </div>
            <span className="font-display font-bold text-xl tracking-tight">EcoHome Coach</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-muted-foreground hover:text-foreground transition-colors font-medium">Fonctionnalités</a>
            <a href="#how" className="text-sm text-muted-foreground hover:text-foreground transition-colors font-medium">Comment ça marche</a>
            <a href="#testimonials" className="text-sm text-muted-foreground hover:text-foreground transition-colors font-medium">Témoignages</a>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" onClick={() => navigate('/auth')} className="rounded-xl">Se connecter</Button>
            <Button onClick={() => navigate('/auth')} className="gradient-primary border-0 rounded-xl shadow-lg">
              Commencer <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-36 pb-24 md:pt-48 md:pb-36">
        <div className="container mx-auto px-4 relative z-10">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="text-center max-w-4xl mx-auto">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: 'spring' }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-8">
              <Sparkles className="h-4 w-4" /> Propulsé par l'Intelligence Artificielle
            </motion.div>
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-display font-bold leading-tight mb-6 tracking-tight">
              Réduisez vos factures
              <br />
              <span className="gradient-text">intelligemment</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed">
              EcoHome Coach analyse votre logement grâce à l'IA et vous guide vers des économies d'énergie réelles. Conseils personnalisés, suivi en temps réel et gamification.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button size="lg" onClick={() => navigate('/auth')} className="gradient-primary border-0 text-lg px-8 py-6 rounded-xl shadow-lg">
                Commencer gratuitement <ArrowRight className="h-5 w-5 ml-2" />
              </Button>
              <Button size="lg" variant="outline" onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })} className="text-lg px-8 py-6 rounded-xl">
                Découvrir <ChevronRight className="h-5 w-5 ml-1" />
              </Button>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.8 }}
            className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-20 max-w-3xl mx-auto">
            {stats.map((s, i) => (
              <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 + i * 0.1 }}>
                <Card className="card-soft text-center hover:border-primary/30 transition-all duration-300">
                  <CardContent className="p-5 md:p-6">
                    <div className="p-2 rounded-xl bg-primary/10 w-fit mx-auto mb-3">
                      <s.icon className="h-5 w-5 text-primary" />
                    </div>
                    <p className="text-2xl md:text-3xl font-display font-bold gradient-text">{s.value}</p>
                    <p className="text-xs md:text-sm text-muted-foreground mt-1">{s.label}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 md:py-36 relative">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-center mb-16">
            <span className="text-primary font-semibold text-sm tracking-wider uppercase">Fonctionnalités</span>
            <h2 className="text-3xl md:text-5xl font-display font-bold mt-3 tracking-tight">Tout ce dont vous avez besoin</h2>
            <p className="text-muted-foreground mt-4 max-w-xl mx-auto">Des outils puissants propulsés par l'IA pour transformer votre logement en espace éco-responsable.</p>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <motion.div key={f.title} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
                <Card className="card-soft h-full hover:border-primary/30 transition-all duration-300 group">
                  <CardContent className="p-8">
                    <div className="p-3 rounded-2xl bg-primary/10 inline-block mb-4 group-hover:scale-105 transition-transform">
                      <f.icon className={`h-7 w-7 ${f.color}`} />
                    </div>
                    <h3 className="text-xl font-display font-semibold mb-3">{f.title}</h3>
                    <p className="text-muted-foreground leading-relaxed">{f.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Video Section */}
      <section className="py-20 md:py-28 relative">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-center mb-12">
            <span className="text-primary font-semibold text-sm tracking-wider uppercase">Découvrez EcoHome en action</span>
            <h2 className="text-3xl md:text-5xl font-display font-bold mt-3 tracking-tight">Votre futur tableau de bord</h2>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.98 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}
            className="max-w-4xl mx-auto rounded-2xl overflow-hidden shadow-soft-lg border border-border/60">
            <video autoPlay loop muted playsInline className="w-full h-auto">
              <source src={promoVideo} type="video/mp4" />
            </video>
          </motion.div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="py-24 md:py-36 bg-secondary/50 relative">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-center mb-16">
            <span className="text-primary font-semibold text-sm tracking-wider uppercase">Comment ça marche</span>
            <h2 className="text-3xl md:text-5xl font-display font-bold mt-3 tracking-tight">3 étapes simples</h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 max-w-4xl mx-auto">
            {[
              { step: '01', title: 'Décrivez votre logement', desc: "Répondez à quelques questions intelligentes. L'IA s'adapte en temps réel pour comprendre vos besoins.", icon: Home },
              { step: '02', title: 'Recevez vos recommandations', desc: "L'IA analyse votre profil et génère un plan d'action personnalisé avec les économies estimées.", icon: Bot },
              { step: '03', title: 'Suivez vos progrès', desc: "Gagnez des badges, participez à des défis et voyez vos économies grandir mois après mois.", icon: Target },
            ].map((s, i) => (
              <motion.div key={s.step} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.2 }}
                className="text-center relative">
                <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl gradient-primary text-primary-foreground text-2xl font-display font-bold mb-6 shadow-lg">
                  {s.step}
                </div>
                <h3 className="text-xl font-display font-semibold mb-3">{s.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section id="testimonials" className="py-24 md:py-36 relative">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="text-center mb-16">
            <span className="text-primary font-semibold text-sm tracking-wider uppercase">Témoignages</span>
            <h2 className="text-3xl md:text-5xl font-display font-bold mt-3 tracking-tight">Ils utilisent EcoHome</h2>
          </motion.div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {testimonials.map((t, i) => (
              <motion.div key={t.name} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.15 }}>
                <Card className="card-soft h-full">
                  <CardContent className="p-8">
                    <div className="flex gap-1 mb-4">
                      {Array.from({ length: t.rating }).map((_, j) => (
                        <Star key={j} className="h-4 w-4 text-accent fill-accent" />
                      ))}
                    </div>
                    <p className="text-muted-foreground italic mb-6">"{t.text}"</p>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl gradient-primary flex items-center justify-center text-primary-foreground font-bold text-sm">
                        {t.name[0]}
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{t.name}</p>
                        <p className="text-xs text-muted-foreground">{t.role}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 md:py-36 relative">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, scale: 0.98 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }}>
            <Card className="gradient-primary border-0 overflow-hidden relative rounded-3xl shadow-soft-lg">
              <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wOCI+PHBhdGggZD0iTTM2IDM0aC0ydi00aDJ2NHptMC02di00aC0ydjRoMnptLTYgNmgtNHYyaDR2LTJ6bTAtNmgtNHYyaDR2LTJ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-60" />
              <CardContent className="p-12 md:p-20 text-center relative z-10">
                <h2 className="text-3xl md:text-5xl font-display font-bold text-primary-foreground mb-4 tracking-tight">
                  Prêt à faire des économies ?
                </h2>
                <p className="text-primary-foreground/90 text-lg max-w-xl mx-auto mb-8">
                  Rejoignez des milliers de foyers qui réduisent leur empreinte carbone tout en économisant.
                </p>
                <Button size="lg" variant="secondary" onClick={() => navigate('/auth')} className="text-lg px-10 py-6 rounded-xl bg-white/95 hover:bg-white text-primary">
                  Créer mon compte <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/60 py-12 bg-secondary/30">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <img src={ecoLogo} alt="EcoHome" className="h-6 w-6 rounded" />
              </div>
              <span className="font-display font-bold">EcoHome Coach</span>
            </div>
            <p className="text-sm text-muted-foreground">© 2026 EcoHome Coach. Tous droits réservés.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
