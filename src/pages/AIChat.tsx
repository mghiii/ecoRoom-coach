import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Send, Leaf, Loader2, Sparkles, Lightbulb, Zap, Droplets, Home, RefreshCw } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import ecoLogo from '@/assets/ecohome-logo.png';

type Msg = { role: 'user' | 'assistant'; content: string };

const quickPrompts = [
  { icon: Lightbulb, text: 'Comment réduire ma facture d\'électricité ?' },
  { icon: Droplets, text: 'Quels éco-gestes pour économiser l\'eau ?' },
  { icon: Zap, text: 'Mon chauffage consomme trop, que faire ?' },
  { icon: Home, text: 'Comment améliorer l\'isolation de mon logement ?' },
  { icon: Sparkles, text: 'Propose-moi un plan d\'action éco sur 30 jours' },
  { icon: RefreshCw, text: 'Analyse mon profil et suggère des améliorations' },
];

export default function AIChat() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  // Load housing profile for context
  const [housingContext, setHousingContext] = useState('');
  useEffect(() => {
    if (!user) return;
    supabase.from('housing_profiles').select('*').eq('user_id', user.id).single().then(({ data }) => {
      if (data) {
        setHousingContext(`Profil logement: ${data.housing_type || 'inconnu'}, ${data.surface_m2 || '?'}m², chauffage ${data.heating_type || 'inconnu'}, ${data.num_occupants || 1} occupant(s), isolation ${data.insulation_quality || 'inconnue'}`);
      }
    });
  }, [user]);

  const send = async (text?: string) => {
    const msg = text || input;
    if (!msg.trim() || loading) return;
    const userMsg: Msg = { role: 'user', content: msg };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    try {
      // Include housing context in first message
      const contextMsg = housingContext && newMessages.length === 1
        ? [{ role: 'user' as const, content: `[Contexte: ${housingContext}]` }, userMsg]
        : newMessages;

      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: contextMsg }),
      });

      if (resp.status === 429) { setMessages(prev => [...prev, { role: 'assistant', content: '⏳ Trop de requêtes, réessayez dans un moment.' }]); setLoading(false); return; }
      if (resp.status === 402) { setMessages(prev => [...prev, { role: 'assistant', content: '💳 Crédits IA épuisés.' }]); setLoading(false); return; }
      if (!resp.ok || !resp.body) throw new Error('Stream failed');

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = '';
      let assistantSoFar = '';

      const upsertAssistant = (chunk: string) => {
        assistantSoFar += chunk;
        setMessages(prev => {
          const last = prev[prev.length - 1];
          if (last?.role === 'assistant' && prev.length > newMessages.length) {
            return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantSoFar } : m);
          }
          return [...prev, { role: 'assistant', content: assistantSoFar }];
        });
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });
        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) upsertAssistant(content);
          } catch { textBuffer = line + '\n' + textBuffer; break; }
        }
      }

      if (user && assistantSoFar) {
        await supabase.from('chat_messages').insert([
          { user_id: user.id, role: 'user', content: msg },
          { user_id: user.id, role: 'assistant', content: assistantSoFar },
        ]);
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: 'assistant', content: 'Désolé, une erreur est survenue. Réessayez !' }]);
    }
    setLoading(false);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)]">
      <div className="flex items-center gap-3 mb-4">
        <img src={ecoLogo} alt="EcoHome" className="h-10 w-10 rounded-xl" />
        <div>
          <h1 className="text-2xl font-display font-bold">Coach IA EcoHome 🤖</h1>
          <p className="text-sm text-muted-foreground">Votre assistant personnel en économies d'énergie</p>
        </div>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-8">
              <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
                <div className="p-4 bg-eco/10 rounded-2xl inline-block mb-4">
                  <Sparkles className="h-12 w-12 text-eco" />
                </div>
                <h2 className="text-xl font-display font-semibold mb-2">Comment puis-je vous aider ?</h2>
                <p className="text-muted-foreground max-w-md">Je suis votre coach éco-responsable. Posez-moi n'importe quelle question sur les économies d'énergie, d'eau ou les éco-gestes !</p>
              </motion.div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full max-w-3xl">
                {quickPrompts.map((p, i) => (
                  <motion.button key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                    onClick={() => send(p.text)}
                    className="p-4 rounded-xl border-2 border-border hover:border-primary/50 hover:bg-primary/5 text-left transition-all group">
                    <p.icon className="h-5 w-5 text-primary mb-2 group-hover:scale-110 transition-transform" />
                    <p className="text-sm font-medium">{p.text}</p>
                  </motion.button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] md:max-w-[70%] p-4 rounded-2xl ${m.role === 'user' ? 'bg-primary text-primary-foreground rounded-br-md' : 'bg-muted rounded-bl-md'}`}>
                  {m.role === 'assistant' ? (
                    <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:m-0 [&>ul]:mt-2 [&>ol]:mt-2">
                      <ReactMarkdown>{m.content}</ReactMarkdown>
                    </div>
                  ) : m.content}
                </div>
              </motion.div>
            ))
          )}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-muted p-4 rounded-2xl rounded-bl-md flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm text-muted-foreground">Réflexion en cours...</span>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t bg-background/50">
          <form onSubmit={e => { e.preventDefault(); send(); }} className="flex gap-2">
            <Input value={input} onChange={e => setInput(e.target.value)} placeholder="Posez votre question sur les économies d'énergie..." className="flex-1" />
            <Button type="submit" size="icon" disabled={loading || !input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </Card>
    </div>
  );
}
