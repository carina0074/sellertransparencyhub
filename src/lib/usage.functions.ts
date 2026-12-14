import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { UsageDay } from "./usage";

const downloadInput = z.object({
  dataset: z.enum(["fee_database", "fee_change_feed", "policy_archive"]),
});

/** Called only after the browser has successfully prepared and started a CSV download. */
export const recordDatasetDownload = createServerFn({ method: "POST" })
  .inputValidator(downloadInput)
  .handler(async () => {
    const { recordUsageEvent } = await import("./usage.server");
    return recordUsageEvent("csv_download", getRequestHeader("user-agent") ?? null);
  });

export const getUsageDailyCounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<UsageDay[]> => {
    const { data: role, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) throw new Error("Unable to verify admin access.");
    if (!role) throw new Error("Admin access required.");

    const { data, error } = await context.supabase
      .from("usage_daily_counts")
      .select("usage_date,csv_downloads,excluded_csv_downloads,public_api_requests,excluded_public_api_requests")
      .order("usage_date", { ascending: false })
      .limit(3660);
    if (error) throw new Error("Unable to load usage totals.");
    return data ?? [];
  });
