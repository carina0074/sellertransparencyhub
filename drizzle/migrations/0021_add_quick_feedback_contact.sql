CREATE OR REPLACE FUNCTION public.add_feedback_follow_up_contact(_id uuid, _follow_up text, _follow_up_email text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE r public.feedback_submissions%ROWTYPE;
BEGIN
  _follow_up := btrim(coalesce(_follow_up, ''));
  _follow_up_email := lower(btrim(coalesce(_follow_up_email, '')));

  IF length(_follow_up) > 300 OR length(_follow_up_email) > 254 THEN RETURN false; END IF;
  IF _follow_up = '' AND _follow_up_email = '' THEN RETURN false; END IF;
  IF _follow_up_email <> '' AND _follow_up_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$' THEN RETURN false; END IF;

  SELECT * INTO r FROM public.feedback_submissions WHERE id = _id;
  IF NOT FOUND OR r.answer IS NULL OR r.follow_up IS NOT NULL
     OR r.follow_up_email IS NOT NULL OR r.follow_up_opt_in
     OR r.created_at < now() - interval '2 hours' THEN RETURN false; END IF;

  IF r.answer = 'yes' AND _follow_up <> '' AND _follow_up NOT IN ('Setting prices','Choosing a marketplace','Estimating profit','Comparing fulfillment options','Research or reporting','Other') THEN
    RETURN false;
  END IF;

  UPDATE public.feedback_submissions
  SET follow_up = nullif(_follow_up, ''),
      follow_up_opt_in = _follow_up_email <> '',
      follow_up_email = nullif(_follow_up_email, '')
  WHERE id = _id;
  RETURN true;
END;
$function$;

REVOKE ALL ON FUNCTION public.add_feedback_follow_up_contact(uuid, text, text) FROM public, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.add_feedback_follow_up_contact(uuid, text, text) TO anon, authenticated, service_role;