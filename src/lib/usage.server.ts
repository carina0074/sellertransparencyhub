import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { isExcludedUsageUserAgent, type UsageEventType } from "./usage";

/**
 * Records one aggregate event without retaining the User-Agent or any IP.
 * Tracking failure never blocks a download or public API response.
 */
export async function recordUsageEvent(eventType: UsageEventType, userAgent: string | null): Promise<boolean> {
  try {
    const { error } = await supabaseAdmin.rpc("record_usage_event", {
      _event_type: eventType,
      _excluded: isExcludedUsageUserAgent(userAgent),
    });
    if (error) throw error;
    return true;
  } catch {
    console.error("[Usage] Aggregate counter update failed.");
    return false;
  }
}
