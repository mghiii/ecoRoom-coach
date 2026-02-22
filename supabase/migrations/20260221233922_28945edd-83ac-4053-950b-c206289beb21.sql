
-- Create a security definer function to check colocation membership without recursion
CREATE OR REPLACE FUNCTION public.is_coloc_member(_user_id uuid, _group_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.colocation_members
    WHERE user_id = _user_id AND group_id = _group_id
  )
$$;

-- Create a function to get user's coloc group ids
CREATE OR REPLACE FUNCTION public.get_user_coloc_groups(_user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT group_id FROM public.colocation_members WHERE user_id = _user_id
$$;

-- Fix colocation_members policies to avoid infinite recursion
DROP POLICY IF EXISTS "Members can view group members" ON public.colocation_members;
CREATE POLICY "Members can view group members"
ON public.colocation_members
FOR SELECT
TO authenticated
USING (group_id IN (SELECT public.get_user_coloc_groups(auth.uid())));

-- Fix profiles coloc policy to avoid recursion through colocation_members
DROP POLICY IF EXISTS "Coloc members can view each others profiles" ON public.profiles;
CREATE POLICY "Coloc members can view each others profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (
  user_id IN (
    SELECT cm.user_id FROM public.colocation_members cm
    WHERE cm.group_id IN (SELECT public.get_user_coloc_groups(auth.uid()))
  )
);

-- Fix user_actions coloc policy similarly  
DROP POLICY IF EXISTS "Coloc members can view each others actions" ON public.user_actions;
CREATE POLICY "Coloc members can view each others actions"
ON public.user_actions
FOR SELECT
TO authenticated
USING (
  user_id IN (
    SELECT cm.user_id FROM public.colocation_members cm
    WHERE cm.group_id IN (SELECT public.get_user_coloc_groups(auth.uid()))
  )
);
