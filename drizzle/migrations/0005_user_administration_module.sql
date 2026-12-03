CREATE OR REPLACE FUNCTION public.can_admin_workforce()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.can_read_workforce()
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = auth.uid()
        AND role = 'admin'
    )
$$;

REVOKE EXECUTE ON FUNCTION public.can_admin_workforce() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_admin_workforce() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.active_admin_count(_exclude_user_id uuid DEFAULT NULL)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT count(DISTINCT ur.user_id)::integer
  FROM public.user_roles ur
  JOIN auth.users u ON u.id = ur.user_id
  WHERE ur.role = 'admin'
    AND (_exclude_user_id IS NULL OR ur.user_id <> _exclude_user_id)
    AND NOT EXISTS (
      SELECT 1
      FROM public.employees e
      WHERE lower(e.work_email) = lower(u.email)
        AND u.email_confirmed_at IS NOT NULL
        AND e.employment_status = 'Terminated'
    )
$$;

REVOKE EXECUTE ON FUNCTION public.active_admin_count(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.active_admin_count(uuid) TO service_role;

CREATE TABLE public.access_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  email text NOT NULL,
  note text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  assigned_role public.app_role,
  reviewed_by uuid,
  reviewed_by_email text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX access_requests_one_pending_per_user
  ON public.access_requests (user_id)
  WHERE status = 'pending';

CREATE INDEX access_requests_status_created_idx
  ON public.access_requests (status, created_at DESC);

GRANT SELECT ON public.access_requests TO authenticated;
GRANT ALL ON public.access_requests TO service_role;

ALTER TABLE public.access_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY access_requests_own_read
  ON public.access_requests
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY access_requests_admin_read
  ON public.access_requests
  FOR SELECT
  TO authenticated
  USING (public.can_admin_workforce());

CREATE TABLE public.role_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_user_id uuid NOT NULL,
  target_email text NOT NULL,
  actor_id uuid NOT NULL,
  actor_email text NOT NULL,
  action text NOT NULL CHECK (action IN ('role_assigned', 'role_changed', 'role_revoked', 'request_approved', 'request_rejected')),
  previous_role public.app_role,
  new_role public.app_role,
  details text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX role_audit_log_created_idx
  ON public.role_audit_log (created_at DESC);

GRANT SELECT ON public.role_audit_log TO authenticated;
GRANT ALL ON public.role_audit_log TO service_role;

ALTER TABLE public.role_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY role_audit_admin_read
  ON public.role_audit_log
  FOR SELECT
  TO authenticated
  USING (public.can_admin_workforce());

CREATE OR REPLACE FUNCTION public.submit_access_request(_note text DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  caller_id uuid := auth.uid();
  caller_email text;
  caller_confirmed timestamptz;
  request_id uuid;
BEGIN
  IF caller_id IS NULL THEN
    RAISE EXCEPTION 'Authentication is required to request access.';
  END IF;

  SELECT email, email_confirmed_at
    INTO caller_email, caller_confirmed
    FROM auth.users
    WHERE id = caller_id;

  IF caller_email IS NULL OR caller_confirmed IS NULL THEN
    RAISE EXCEPTION 'Please verify your email address before requesting workspace access.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.employees e
    WHERE lower(e.work_email) = lower(caller_email)
      AND e.employment_status = 'Terminated'
  ) THEN
    RAISE EXCEPTION 'Terminated employees cannot request application access.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = caller_id) THEN
    RAISE EXCEPTION 'Your account already has workforce access.';
  END IF;

  IF length(coalesce(_note, '')) > 500 THEN
    RAISE EXCEPTION 'Request note must be 500 characters or fewer.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.access_requests
    WHERE user_id = caller_id
      AND status = 'pending'
  ) THEN
    RAISE EXCEPTION 'You already have a pending access request.';
  END IF;

  INSERT INTO public.access_requests (user_id, email, note, status)
  VALUES (caller_id, lower(trim(caller_email)), nullif(trim(_note), ''), 'pending')
  RETURNING id INTO request_id;

  RETURN request_id;
END
$$;

REVOKE EXECUTE ON FUNCTION public.submit_access_request(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_access_request(text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_assign_user_role(_target_user_id uuid, _role public.app_role)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  caller_id uuid := auth.uid();
  actor_email text;
  target_email text;
  target_confirmed timestamptz;
  prev_role public.app_role;
BEGIN
  IF NOT public.can_admin_workforce() THEN
    RAISE EXCEPTION 'Only authorized administrators can manage user permissions.';
  END IF;

  SELECT email, email_confirmed_at
    INTO target_email, target_confirmed
    FROM auth.users
    WHERE id = _target_user_id;

  IF target_email IS NULL THEN
    RAISE EXCEPTION 'User account not found.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.employees e
    WHERE lower(e.work_email) = lower(target_email)
      AND target_confirmed IS NOT NULL
      AND e.employment_status = 'Terminated'
  ) THEN
    RAISE EXCEPTION 'Terminated employees cannot be assigned application access.';
  END IF;

  SELECT role
    INTO prev_role
    FROM public.user_roles
    WHERE user_id = _target_user_id
    LIMIT 1
    FOR UPDATE;

  IF prev_role = 'admin' AND _role <> 'admin' AND public.active_admin_count(_target_user_id) = 0 THEN
    RAISE EXCEPTION 'Cannot demote the last active administrator.';
  END IF;

  DELETE FROM public.user_roles WHERE user_id = _target_user_id;
  INSERT INTO public.user_roles (user_id, role) VALUES (_target_user_id, _role);

  SELECT email INTO actor_email FROM auth.users WHERE id = caller_id;

  INSERT INTO public.role_audit_log (
    target_user_id,
    target_email,
    actor_id,
    actor_email,
    action,
    previous_role,
    new_role
  ) VALUES (
    _target_user_id,
    lower(target_email),
    caller_id,
    coalesce(lower(actor_email), ''),
    CASE WHEN prev_role IS NULL THEN 'role_assigned' ELSE 'role_changed' END,
    prev_role,
    _role
  );
END
$$;

REVOKE EXECUTE ON FUNCTION public.admin_assign_user_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_assign_user_role(uuid, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_revoke_user_role(_target_user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  caller_id uuid := auth.uid();
  actor_email text;
  target_email text;
  prev_role public.app_role;
BEGIN
  IF NOT public.can_admin_workforce() THEN
    RAISE EXCEPTION 'Only authorized administrators can manage user permissions.';
  END IF;

  SELECT email INTO target_email FROM auth.users WHERE id = _target_user_id;
  IF target_email IS NULL THEN
    RAISE EXCEPTION 'User account not found.';
  END IF;

  SELECT role
    INTO prev_role
    FROM public.user_roles
    WHERE user_id = _target_user_id
    LIMIT 1
    FOR UPDATE;

  IF prev_role IS NULL THEN
    RAISE EXCEPTION 'User does not currently have an assigned role.';
  END IF;

  IF prev_role = 'admin' AND public.active_admin_count(_target_user_id) = 0 THEN
    RAISE EXCEPTION 'Cannot remove the last active administrator.';
  END IF;

  DELETE FROM public.user_roles WHERE user_id = _target_user_id;

  SELECT email INTO actor_email FROM auth.users WHERE id = caller_id;

  INSERT INTO public.role_audit_log (
    target_user_id,
    target_email,
    actor_id,
    actor_email,
    action,
    previous_role,
    new_role
  ) VALUES (
    _target_user_id,
    lower(target_email),
    caller_id,
    coalesce(lower(actor_email), ''),
    'role_revoked',
    prev_role,
    NULL
  );
END
$$;

REVOKE EXECUTE ON FUNCTION public.admin_revoke_user_role(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_revoke_user_role(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_review_access_request(
  _request_id uuid,
  _decision text,
  _role public.app_role DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  caller_id uuid := auth.uid();
  actor_email text;
  req public.access_requests;
  target_confirmed timestamptz;
BEGIN
  IF NOT public.can_admin_workforce() THEN
    RAISE EXCEPTION 'Only authorized administrators can review access requests.';
  END IF;

  IF _decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Decision must be approved or rejected.';
  END IF;

  SELECT *
    INTO req
    FROM public.access_requests
    WHERE id = _request_id
    FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Access request not found.';
  END IF;

  IF req.status <> 'pending' THEN
    RAISE EXCEPTION 'This access request has already been reviewed.';
  END IF;

  SELECT email INTO actor_email FROM auth.users WHERE id = caller_id;

  IF _decision = 'approved' THEN
    IF _role IS NULL THEN
      RAISE EXCEPTION 'Select a role to approve this access request.';
    END IF;

    SELECT email_confirmed_at INTO target_confirmed FROM auth.users WHERE id = req.user_id;

    IF EXISTS (
      SELECT 1
      FROM public.employees e
      WHERE lower(e.work_email) = lower(req.email)
        AND target_confirmed IS NOT NULL
        AND e.employment_status = 'Terminated'
    ) THEN
      RAISE EXCEPTION 'Terminated employees cannot be assigned application access.';
    END IF;

    DELETE FROM public.user_roles WHERE user_id = req.user_id;
    INSERT INTO public.user_roles (user_id, role) VALUES (req.user_id, _role);

    UPDATE public.access_requests
      SET status = 'approved',
          assigned_role = _role,
          reviewed_by = caller_id,
          reviewed_by_email = coalesce(lower(actor_email), ''),
          reviewed_at = now(),
          updated_at = now()
      WHERE id = req.id;

    INSERT INTO public.role_audit_log (
      target_user_id,
      target_email,
      actor_id,
      actor_email,
      action,
      previous_role,
      new_role,
      details
    ) VALUES (
      req.user_id,
      lower(req.email),
      caller_id,
      coalesce(lower(actor_email), ''),
      'request_approved',
      NULL,
      _role,
      req.note
    );
  ELSE
    UPDATE public.access_requests
      SET status = 'rejected',
          reviewed_by = caller_id,
          reviewed_by_email = coalesce(lower(actor_email), ''),
          reviewed_at = now(),
          updated_at = now()
      WHERE id = req.id;

    INSERT INTO public.role_audit_log (
      target_user_id,
      target_email,
      actor_id,
      actor_email,
      action,
      previous_role,
      new_role,
      details
    ) VALUES (
      req.user_id,
      lower(req.email),
      caller_id,
      coalesce(lower(actor_email), ''),
      'request_rejected',
      NULL,
      NULL,
      req.note
    );
  END IF;
END
$$;

REVOKE EXECUTE ON FUNCTION public.admin_review_access_request(uuid, text, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_access_request(uuid, text, public.app_role) TO authenticated, service_role;