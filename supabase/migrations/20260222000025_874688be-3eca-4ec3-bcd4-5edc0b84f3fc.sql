
-- Table to persist user challenge progress
CREATE TABLE public.user_challenges (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  challenge_id TEXT NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  progress INTEGER NOT NULL DEFAULT 0,
  completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  UNIQUE(user_id, challenge_id)
);

ALTER TABLE public.user_challenges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own challenges"
ON public.user_challenges FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Coloc members can view each other's challenges
CREATE POLICY "Coloc members can view challenges"
ON public.user_challenges FOR SELECT
USING (user_id IN (
  SELECT cm.user_id FROM colocation_members cm
  WHERE cm.group_id IN (SELECT get_user_coloc_groups(auth.uid()))
));
