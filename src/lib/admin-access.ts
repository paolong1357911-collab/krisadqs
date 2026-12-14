import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Email and browser storage never grant privileges; Cloud owns the role. */
export async function fetchAdminAccess(userId: string): Promise<boolean> {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user || user.id !== userId) return false;
  const { data, error } = await supabase.rpc("has_role", {
    _user_id: user.id,
    _role: "admin",
  });
  if (error) throw error;
  return data === true;
}

export function adminAccessQuery(userId: string) {
  return queryOptions({
    queryKey: ["is-admin", userId],
    queryFn: () => fetchAdminAccess(userId),
    staleTime: 0,
    retry: false,
  });
}