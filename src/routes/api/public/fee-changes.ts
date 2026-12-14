import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/fee-changes")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { recordUsageEvent } = await import("@/lib/usage.server");
        await recordUsageEvent("public_api_request", request.headers.get("user-agent"));
        const { supabase } = await import("@/integrations/supabase/client");
        const { data, error } = await supabase
          .from("fee_changes")
          .select("id,record_id,marketplace,region,fee_type,category,title,old_value,new_value,value_type,change_amount,change_details,effective_date,announcement_date,impact_level,source_url,source_title,summary,effective_date_precision,effective_period,evidence_details")
          .order("effective_date", { ascending: false });
        if (error) {
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }
        return new Response(JSON.stringify({ count: data?.length ?? 0, data: data ?? [] }, null, 2), {
          status: 200,
          headers: {
            "content-type": "application/json",
            "cache-control": "public, max-age=300",
            "access-control-allow-origin": "*",
          },
        });
      },
    },
  },
});