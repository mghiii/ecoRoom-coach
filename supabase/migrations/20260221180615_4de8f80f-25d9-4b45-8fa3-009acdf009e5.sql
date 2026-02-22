
-- Fix colocation_groups SELECT policy (was self-referencing wrong column)
DROP POLICY IF EXISTS "Members can view their group" ON public.colocation_groups;
CREATE POLICY "Members can view their group"
ON public.colocation_groups FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM colocation_members
    WHERE colocation_members.group_id = colocation_groups.id
    AND colocation_members.user_id = auth.uid()
  )
);

-- Also allow seeing groups by invite_code for joining
CREATE POLICY "Anyone can find group by invite code"
ON public.colocation_groups FOR SELECT
TO authenticated
USING (true);

-- Fix colocation_members policy (was self-referencing wrong column)
DROP POLICY IF EXISTS "Members can view members" ON public.colocation_members;
CREATE POLICY "Members can view group members"
ON public.colocation_members FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM colocation_members cm2
    WHERE cm2.group_id = colocation_members.group_id
    AND cm2.user_id = auth.uid()
  )
);

CREATE POLICY "Users can join groups"
ON public.colocation_members FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- Allow members to read other members' user_actions for leaderboard
CREATE POLICY "Coloc members can view each others actions"
ON public.user_actions FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM colocation_members cm1
    JOIN colocation_members cm2 ON cm1.group_id = cm2.group_id
    WHERE cm1.user_id = auth.uid()
    AND cm2.user_id = user_actions.user_id
  )
);

-- Allow coloc members to see each other's profiles
CREATE POLICY "Coloc members can view each others profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM colocation_members cm1
    JOIN colocation_members cm2 ON cm1.group_id = cm2.group_id
    WHERE cm1.user_id = auth.uid()
    AND cm2.user_id = profiles.user_id
  )
);
