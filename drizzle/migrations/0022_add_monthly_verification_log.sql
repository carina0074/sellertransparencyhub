CREATE TABLE public.monthly_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  month date NOT NULL,
  date_completed date NOT NULL,
  records_checked integer NOT NULL,
  records_updated integer NOT NULL,
  corrections_issued integer NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT monthly_verifications_month_unique UNIQUE (month),
  CONSTRAINT monthly_verifications_month_start CHECK (month = date_trunc('month', month)::date),
  CONSTRAINT monthly_verifications_counts_nonnegative CHECK (records_checked >= 0 AND records_updated >= 0 AND corrections_issued >= 0),
  CONSTRAINT monthly_verifications_notes_length CHECK (notes IS NULL OR char_length(notes) <= 2000)
);

GRANT SELECT ON public.monthly_verifications TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.monthly_verifications TO authenticated;
GRANT ALL ON public.monthly_verifications TO service_role;

ALTER TABLE public.monthly_verifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read monthly verification entries"
ON public.monthly_verifications FOR SELECT TO anon, authenticated
USING (true);

CREATE POLICY "Admins can add monthly verification entries"
ON public.monthly_verifications FOR INSERT TO authenticated
WITH CHECK ((select private.has_role((select auth.uid()), 'admin'::app_role)));

CREATE POLICY "Admins can update monthly verification entries"
ON public.monthly_verifications FOR UPDATE TO authenticated
USING ((select private.has_role((select auth.uid()), 'admin'::app_role)))
WITH CHECK ((select private.has_role((select auth.uid()), 'admin'::app_role)));

CREATE POLICY "Admins can delete monthly verification entries"
ON public.monthly_verifications FOR DELETE TO authenticated
USING ((select private.has_role((select auth.uid()), 'admin'::app_role)));

COMMENT ON TABLE public.monthly_verifications IS 'Public monthly verification log. Entry month and completion date are maintainer-supplied; no rows are seeded.';