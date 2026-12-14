CREATE TABLE public.usage_daily_counts (
  usage_date date PRIMARY KEY,
  csv_downloads integer NOT NULL DEFAULT 0,
  excluded_csv_downloads integer NOT NULL DEFAULT 0,
  public_api_requests integer NOT NULL DEFAULT 0,
  excluded_public_api_requests integer NOT NULL DEFAULT 0,
  CONSTRAINT usage_daily_counts_nonnegative CHECK (
    csv_downloads >= 0 AND excluded_csv_downloads >= 0
    AND public_api_requests >= 0 AND excluded_public_api_requests >= 0
  )
);

GRANT SELECT ON public.usage_daily_counts TO authenticated;
GRANT ALL ON public.usage_daily_counts TO service_role;

ALTER TABLE public.usage_daily_counts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read daily usage counts"
ON public.usage_daily_counts FOR SELECT TO authenticated
USING ((select private.has_role((select auth.uid()), 'admin'::public.app_role)));

CREATE OR REPLACE FUNCTION public.record_usage_event(_event_type text, _excluded boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
BEGIN
  IF _event_type NOT IN ('csv_download', 'public_api_request') THEN
    RAISE EXCEPTION 'Unsupported usage event type';
  END IF;

  INSERT INTO public.usage_daily_counts (
    usage_date, csv_downloads, excluded_csv_downloads,
    public_api_requests, excluded_public_api_requests
  ) VALUES (
    (now() AT TIME ZONE 'America/New_York')::date,
    CASE WHEN _event_type = 'csv_download' AND NOT _excluded THEN 1 ELSE 0 END,
    CASE WHEN _event_type = 'csv_download' AND _excluded THEN 1 ELSE 0 END,
    CASE WHEN _event_type = 'public_api_request' AND NOT _excluded THEN 1 ELSE 0 END,
    CASE WHEN _event_type = 'public_api_request' AND _excluded THEN 1 ELSE 0 END
  )
  ON CONFLICT (usage_date) DO UPDATE SET
    csv_downloads = public.usage_daily_counts.csv_downloads + EXCLUDED.csv_downloads,
    excluded_csv_downloads = public.usage_daily_counts.excluded_csv_downloads + EXCLUDED.excluded_csv_downloads,
    public_api_requests = public.usage_daily_counts.public_api_requests + EXCLUDED.public_api_requests,
    excluded_public_api_requests = public.usage_daily_counts.excluded_public_api_requests + EXCLUDED.excluded_public_api_requests;
END;
$function$;

REVOKE ALL ON FUNCTION public.record_usage_event(text, boolean) FROM public, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.record_usage_event(text, boolean) TO service_role;

COMMENT ON TABLE public.usage_daily_counts IS 'Admin-only aggregate daily CSV download and public data API counts. America/New_York calendar days; no IP addresses, user agents, personal data or request-level logs. No backfill.';
COMMENT ON FUNCTION public.record_usage_event(text, boolean) IS 'Server-only atomic increment for one supported aggregate usage event; execution is restricted to service_role.';