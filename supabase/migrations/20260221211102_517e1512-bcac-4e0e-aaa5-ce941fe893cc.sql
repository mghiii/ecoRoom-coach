
-- Create housing_audits table to store étiquettes
CREATE TABLE public.housing_audits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  label TEXT NOT NULL DEFAULT 'Audit',
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  ai_recommendations JSONB DEFAULT '[]'::jsonb,
  scores JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.housing_audits ENABLE ROW LEVEL SECURITY;

-- Users can manage their own audits
CREATE POLICY "Users can manage own audits"
ON public.housing_audits
FOR ALL
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Admins can view all audits
CREATE POLICY "Admins can view all audits"
ON public.housing_audits
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role));

-- Index for fast user lookups
CREATE INDEX idx_housing_audits_user_id ON public.housing_audits(user_id);
CREATE INDEX idx_housing_audits_created_at ON public.housing_audits(created_at DESC);
