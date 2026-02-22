
-- Fix colocation_groups SELECT policies: change from RESTRICTIVE to PERMISSIVE
DROP POLICY IF EXISTS "Anyone can find group by invite code" ON public.colocation_groups;
DROP POLICY IF EXISTS "Members can view their group" ON public.colocation_groups;

CREATE POLICY "Anyone can find group by invite code"
ON public.colocation_groups
FOR SELECT
TO authenticated
USING (true);

-- Allow authenticated users to view profiles for leaderboard
DROP POLICY IF EXISTS "Authenticated users can view profiles for leaderboard" ON public.profiles;
CREATE POLICY "Authenticated users can view profiles for leaderboard"
ON public.profiles
FOR SELECT
TO authenticated
USING (true);
