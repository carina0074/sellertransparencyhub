import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabase } from "@/integrations/supabase/client";
import {
  normalizeMonthlyVerificationInput,
  sortMonthlyVerifications,
  type MonthlyVerification,
  type MonthlyVerificationInput,
} from "./monthly-verifications";

const COLUMNS = "id,month,date_completed,records_checked,records_updated,corrections_issued,notes,created_at";

export const monthlyVerificationsQuery = queryOptions({
  queryKey: ["monthly-verifications"],
  queryFn: () => getMonthlyVerifications(),
});

export const getMonthlyVerifications = createServerFn({ method: "GET" }).handler(
  async (): Promise<MonthlyVerification[]> => {
    const { data, error } = await supabase
      .from("monthly_verifications")
      .select(COLUMNS)
      .order("month", { ascending: false })
      .order("date_completed", { ascending: false })
      .limit(120);
    if (error) throw new Error("Unable to load monthly verification entries.");
    return sortMonthlyVerifications(data ?? []);
  },
);

export const createMonthlyVerification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: MonthlyVerificationInput) => normalizeMonthlyVerificationInput(input))
  .handler(async ({ data, context }): Promise<MonthlyVerification> => {
    const { data: role, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) throw new Error("Unable to verify admin access.");
    if (!role) throw new Error("Admin access required.");

    const { data: entry, error } = await context.supabase
      .from("monthly_verifications")
      .insert(data)
      .select(COLUMNS)
      .single();
    if (error?.code === "23505") throw new Error("An entry for this month already exists.");
    if (error || !entry) throw new Error("Unable to save the monthly verification entry.");
    return entry;
  });
