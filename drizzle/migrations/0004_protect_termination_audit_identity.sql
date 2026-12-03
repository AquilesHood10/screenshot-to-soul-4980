REVOKE SELECT ON public.employee_history FROM authenticated;
GRANT SELECT(id,employee_uuid,action,old_record,new_record,created_at) ON public.employee_history TO authenticated;