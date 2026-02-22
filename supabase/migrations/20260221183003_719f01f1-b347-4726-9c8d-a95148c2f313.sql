-- Allow members to leave (delete themselves from) colocation groups
CREATE POLICY "Users can leave groups"
ON public.colocation_members
FOR DELETE
USING (auth.uid() = user_id);