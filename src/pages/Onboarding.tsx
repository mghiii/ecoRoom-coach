import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Home, Flame, Users, Thermometer, Droplets, Zap, ArrowRight, ArrowLeft, Check, Sparkles, Loader2, Lightbulb, Plug, Sun, Moon, Tv, Wifi, Car, Leaf, ShowerHead, Clock } from 'lucide-react';
import { toast } from 'sonner';
import ecoLogo from '@/assets/ecohome-logo.png';

const ICON_MAP: Record<string, any> = { home: Home, flame: Flame, droplets: Droplets, zap: Zap, thermometer: Thermometer, users: Users, plug: Plug, sun: Sun, moon: Moon, tv: Tv, wifi: Wifi, car: Car, leaf: Leaf, shower: ShowerHead, clock: Clock };

type Question = {
  key: string;
  label: string;
  icon: string;
  options?: string[];
  type?: string;
  multi?: boolean;
  tip?: string;
};

const baseQuestions: Question[] = [
  // Logement
  { key: 'housing_type', label: 'Quel est votre type de logement ?', icon: 'home', options: ['Appartement', 'Maison', 'Studio', 'Colocation'] },
  { key: 'num_occupants', label: 'Combien de personnes vivent dans votre logement ?', icon: 'users', options: ['1', '2', '3', '4', '5+'] },
  { key: 'heating_type', label: 'Quel type de chauffage utilisez-vous ?', icon: 'flame', options: ['Électrique', 'Gaz', 'Fioul', 'Pompe à chaleur', 'Bois'], tip: 'Le chauffage représente 60% de la consommation d\'un logement' },
  { key: 'insulation_quality', label: "Comment évaluez-vous l'isolation de votre logement ?", icon: 'thermometer', options: ['Bonne', 'Moyenne', 'Mauvaise', 'Je ne sais pas'] },
  // Eau
  { key: 'hot_water_type', label: "Comment chauffez-vous votre eau ?", icon: 'droplets', options: ['Chauffe-eau électrique', 'Chaudière gaz', 'Ballon thermodynamique', 'Solaire', 'Je ne sais pas'], tip: 'L\'eau chaude représente 10-15% de votre facture' },
  { key: 'habits_shower', label: 'Plutôt douche ou bain ?', icon: 'shower', options: ['Douche courte (<5min)', 'Douche longue (>10min)', 'Bain régulier', 'Mix douche/bain'] },
  { key: 'shower_frequency', label: 'Combien de douches/bains par jour dans le foyer ?', icon: 'droplets', options: ['1', '2', '3', '4+'] },
  // Énergie
  { key: 'lighting_type', label: 'Quel type d\'éclairage utilisez-vous principalement ?', icon: 'zap', options: ['LED partout', 'Mix LED/halogène', 'Surtout halogène/incandescent', 'Je ne sais pas'] },
  { key: 'appliances', label: 'Quels gros appareils électriques possédez-vous ?', icon: 'plug', multi: true, options: ['Lave-vaisselle', 'Sèche-linge', 'Congélateur', 'Climatisation', 'Four électrique', 'Machine à laver'] },
  { key: 'standby_habits', label: 'Éteignez-vous vos appareils en veille ?', icon: 'tv', options: ['Toujours', 'Souvent', 'Rarement', 'Jamais'], tip: 'La veille représente jusqu\'à 10% de la facture électrique' },
  // Chauffage
  { key: 'heating_schedule', label: 'Comment gérez-vous le chauffage quand vous êtes absent ?', icon: 'thermometer', options: ['Je le laisse allumé', 'Je baisse un peu', 'Je coupe complètement', 'J\'ai un thermostat programmable'], tip: 'Un thermostat programmable économise jusqu\'à 15%' },
  { key: 'heating_temp', label: 'À quelle température chauffez-vous en hiver ?', icon: 'flame', options: ['< 18°C', '18-19°C', '20-21°C', '22°C+'], tip: '1°C de moins = 7% d\'économie sur le chauffage' },
  // Habitudes
  { key: 'windows_habit', label: 'À quelle fréquence aérez-vous votre logement ?', icon: 'sun', options: ['Tous les jours 5-10min', 'Tous les jours >30min', 'Rarement', 'Fenêtres souvent ouvertes'], tip: 'Aérer 5-10min/jour suffit sans perdre trop de chaleur' },
  { key: 'laundry_temp', label: 'À quelle température lavez-vous votre linge ?', icon: 'droplets', options: ['Froid (30°C)', 'Tiède (40°C)', 'Chaud (60°C+)', 'Variable'] },
  { key: 'cooking_method', label: 'Quel est votre mode de cuisson principal ?', icon: 'flame', options: ['Plaque induction', 'Plaque vitrocéramique', 'Gaz', 'Four principalement'] },
  { key: 'transport', label: 'Quel est votre mode de transport principal ?', icon: 'car', options: ['Voiture essence/diesel', 'Voiture électrique', 'Transports en commun', 'Vélo/marche', 'Mix'] },
];

export default function Onboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [questions, setQuestions] = useState<Question[]>(baseQuestions);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadingAI, setLoadingAI] = useState(false);
  const [aiTip, setAiTip] = useState<string | null>(null);

  const q = questions[step];
  const totalSteps = questions.length;
  const progress = ((step + 1) / totalSteps) * 100;
  const IconComp = ICON_MAP[q?.icon] || Home;

  useEffect(() => {
    if (step === baseQuestions.length && questions.length === baseQuestions.length) {
      fetchAIQuestion();
    }
  }, [step]);

  const fetchAIQuestion = async () => {
    setLoadingAI(true);
    try {
      const { data, error } = await supabase.functions.invoke('ai-onboarding', {
        body: { answers, step: questions.length },
      });
      if (error) throw error;
      if (data?.question) {
        setQuestions(prev => [...prev, {
          key: data.key || `ai_q_${prev.length}`,
          label: data.question,
          icon: data.icon || 'zap',
          options: data.options,
          type: data.type === 'number' ? 'number' : data.type === 'text' ? 'text' : undefined,
          tip: data.tip,
        }]);
        setAiTip(data.tip || null);
      }
    } catch (err) {
      console.error('AI question error:', err);
    }
    setLoadingAI(false);
  };

  const handleSelect = (value: string) => {
    if (q.multi) {
      setSelected(prev => prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value]);
    } else {
      const newAnswers = { ...answers, [q.key]: value };
      setAnswers(newAnswers);
      setTimeout(() => {
        if (step < questions.length - 1) {
          setStep(s => s + 1);
          setAiTip(null);
        } else {
          handleFinish(newAnswers);
        }
      }, 400);
    }
  };

  const goNext = () => {
    if (q.multi) {
      setAnswers(prev => ({ ...prev, [q.key]: selected }));
      setSelected([]);
    }
    setAiTip(null);
    if (step < questions.length - 1) {
      setStep(s => s + 1);
    } else {
      handleFinish();
    }
  };

  const handleFinish = async (overrideAnswers?: Record<string, any>) => {
    if (!user) return;
    setSaving(true);
    const fa = overrideAnswers || { ...answers };
    if (q?.multi && !overrideAnswers) fa[q.key] = selected;

    const { error } = await supabase.from('housing_profiles').upsert({
      user_id: user.id,
      housing_type: fa.housing_type,
      heating_type: fa.heating_type,
      insulation_quality: fa.insulation_quality,
      num_occupants: parseInt(fa.num_occupants) || 1,
      habits: {
        shower: fa.habits_shower,
        shower_frequency: fa.shower_frequency,
        hot_water: fa.hot_water_type,
        lighting: fa.lighting_type,
        standby: fa.standby_habits,
        heating_schedule: fa.heating_schedule,
        heating_temp: fa.heating_temp,
        windows: fa.windows_habit,
        laundry_temp: fa.laundry_temp,
        cooking: fa.cooking_method,
        transport: fa.transport,
        ...Object.fromEntries(Object.entries(fa).filter(([k]) => k.startsWith('ai_q_'))),
      },
      appliances: fa.appliances || [],
      onboarding_completed: true,
    }, { onConflict: 'user_id' });

    if (error) {
      toast.error('Erreur lors de la sauvegarde');
    } else {
      toast.success('Profil logement créé ! 🏠');
      navigate('/dashboard');
    }
    setSaving(false);
  };

  if (loadingAI && step >= questions.length) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center">
          <div className="p-4 bg-eco/10 rounded-2xl inline-block mb-6">
            <Sparkles className="h-10 w-10 text-eco animate-pulse" />
          </div>
          <h2 className="text-xl font-display font-semibold mb-2">L'IA analyse vos réponses...</h2>
          <p className="text-muted-foreground">Génération de questions personnalisées</p>
          <Loader2 className="h-6 w-6 animate-spin mx-auto mt-4 text-primary" />
        </motion.div>
      </div>
    );
  }

  if (!q) return null;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0">
        <div className="absolute top-20 -left-20 w-72 h-72 bg-eco/5 rounded-full blur-3xl" />
        <div className="absolute bottom-20 -right-20 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-lg relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-3 mb-4">
            <img src={ecoLogo} alt="EcoHome" className="h-10 w-10 rounded-xl" />
            <span className="text-2xl font-display font-bold">EcoHome Coach</span>
          </div>
          <p className="text-muted-foreground">Personnalisons vos conseils grâce à l'IA</p>
        </div>

        <Progress value={progress} className="mb-8 h-2" />

        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.3 }}>
            <Card className="border-0 shadow-xl glass-card">
              <CardContent className="p-8">
                {step >= baseQuestions.length && (
                  <div className="flex items-center gap-2 mb-4">
                    <Sparkles className="h-4 w-4 text-eco" />
                    <span className="text-xs font-medium text-eco">Question générée par l'IA</span>
                  </div>
                )}

                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-primary/10 rounded-xl">
                    <IconComp className="h-6 w-6 text-primary" />
                  </div>
                  <h2 className="text-lg font-display font-semibold">{q.label}</h2>
                </div>

                {(aiTip || q.tip) && (
                  <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
                    className="flex items-start gap-2 p-3 rounded-lg bg-eco/10 border border-eco/20 mb-4">
                    <Lightbulb className="h-4 w-4 text-eco mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-eco">{aiTip || q.tip}</p>
                  </motion.div>
                )}

                {q.type === 'number' || q.type === 'text' ? (
                  <Input type={q.type} placeholder={q.type === 'number' ? 'Ex: 45' : 'Votre réponse...'} value={answers[q.key] || ''} onChange={e => setAnswers(prev => ({ ...prev, [q.key]: e.target.value }))} className="text-lg" />
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {q.options?.map(opt => {
                      const isSelected = q.multi ? selected.includes(opt) : answers[q.key] === opt;
                      return (
                        <button key={opt} onClick={() => handleSelect(opt)}
                          className={`p-4 rounded-xl border-2 text-left transition-all ${isSelected ? 'border-primary bg-primary/10 text-primary font-medium' : 'border-border hover:border-primary/50 hover:bg-muted'}`}>
                          <div className="flex items-center gap-2">
                            {isSelected && <Check className="h-4 w-4" />}
                            <span className="text-sm">{opt}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex justify-between mt-8">
                  <Button variant="ghost" onClick={() => { setStep(s => s - 1); setAiTip(null); }} disabled={step === 0}>
                    <ArrowLeft className="h-4 w-4 mr-2" />Précédent
                  </Button>
                  <Button onClick={goNext} disabled={saving || (!q.multi && !q.type && !answers[q.key])}>
                    {step >= questions.length - 1 ? (saving ? 'Sauvegarde...' : 'Terminer') : 'Suivant'}
                    {saving ? <Loader2 className="h-4 w-4 ml-2 animate-spin" /> : <ArrowRight className="h-4 w-4 ml-2" />}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>

        <p className="text-center text-sm text-muted-foreground mt-4">Étape {step + 1} sur {totalSteps}</p>
      </div>
    </div>
  );
}
