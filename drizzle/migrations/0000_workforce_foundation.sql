CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE TYPE public.app_role AS ENUM ('admin','manager','viewer');
CREATE TABLE public.user_roles(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,role public.app_role NOT NULL,UNIQUE(user_id,role));
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_roles ON public.user_roles FOR SELECT TO authenticated USING(user_id=auth.uid());
CREATE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;
CREATE FUNCTION public.can_read_workforce() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid()) $$;
CREATE FUNCTION public.can_edit_workforce() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND role IN ('admin','manager')) $$;
REVOKE EXECUTE ON FUNCTION public.can_read_workforce(),public.can_edit_workforce() FROM PUBLIC,anon; GRANT EXECUTE ON FUNCTION public.can_read_workforce(),public.can_edit_workforce() TO authenticated,service_role;
CREATE TABLE public.employees(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),employee_id text NOT NULL,first_name text NOT NULL,last_name text NOT NULL,work_email text NOT NULL,department text NOT NULL,job_title text NOT NULL,supervisor text NOT NULL DEFAULT '',employment_status text NOT NULL DEFAULT 'Active' CHECK(employment_status IN ('Active','Inactive','On leave')),hire_date date NOT NULL,shift_assignment text NOT NULL DEFAULT 'Day shift',created_at timestamptz NOT NULL DEFAULT now(),updated_at timestamptz NOT NULL DEFAULT now(),CONSTRAINT employee_id_unique UNIQUE(employee_id));
GRANT SELECT,INSERT,UPDATE ON public.employees TO authenticated; GRANT ALL ON public.employees TO service_role;
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
CREATE POLICY workforce_read ON public.employees FOR SELECT TO authenticated USING(public.can_read_workforce());
CREATE POLICY workforce_add ON public.employees FOR INSERT TO authenticated WITH CHECK(public.can_edit_workforce());
CREATE POLICY workforce_edit ON public.employees FOR UPDATE TO authenticated USING(public.can_edit_workforce()) WITH CHECK(public.can_edit_workforce());
CREATE UNIQUE INDEX employee_id_normalized_unique ON public.employees(lower(trim(employee_id)));
CREATE INDEX employee_name_search ON public.employees USING gin ((first_name||' '||last_name) gin_trgm_ops);
CREATE INDEX employee_id_search ON public.employees USING gin(employee_id gin_trgm_ops);
CREATE INDEX employee_filters ON public.employees(department,employment_status,last_name,id);
CREATE INDEX employee_status ON public.employees(employment_status);
CREATE TABLE public.employee_history(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),employee_uuid uuid NOT NULL REFERENCES public.employees(id),actor_id uuid,action text NOT NULL,old_record jsonb,new_record jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.employee_history TO authenticated; GRANT ALL ON public.employee_history TO service_role;
ALTER TABLE public.employee_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY history_read ON public.employee_history FOR SELECT TO authenticated USING(public.can_read_workforce());
CREATE INDEX history_employee ON public.employee_history(employee_uuid,created_at DESC);
CREATE FUNCTION public.employee_normalize() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN NEW.employee_id=upper(trim(NEW.employee_id)); NEW.first_name=trim(NEW.first_name); NEW.last_name=trim(NEW.last_name); NEW.updated_at=now(); RETURN NEW; END $$;
CREATE TRIGGER employee_normalize BEFORE INSERT OR UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION public.employee_normalize();
CREATE FUNCTION public.employee_audit() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO public.employee_history(employee_uuid,actor_id,action,old_record,new_record) VALUES(NEW.id,auth.uid(),CASE WHEN TG_OP='INSERT' THEN 'Employee added' WHEN OLD.department IS DISTINCT FROM NEW.department THEN 'Department transfer' ELSE 'Employee updated' END,CASE WHEN TG_OP='UPDATE' THEN to_jsonb(OLD) ELSE NULL END,to_jsonb(NEW)); RETURN NEW; END $$;
CREATE TRIGGER employee_audit AFTER INSERT OR UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION public.employee_audit();
CREATE TABLE public.workforce_events(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),employee_uuid uuid NOT NULL REFERENCES public.employees(id),event_date date NOT NULL,event_type text NOT NULL CHECK(event_type IN ('attendance','overtime')),hours numeric(8,2) NOT NULL DEFAULT 0 CHECK(hours>=0),created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE ON public.workforce_events TO authenticated; GRANT ALL ON public.workforce_events TO service_role;
ALTER TABLE public.workforce_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY event_read ON public.workforce_events FOR SELECT TO authenticated USING(public.can_read_workforce());
CREATE POLICY event_add ON public.workforce_events FOR INSERT TO authenticated WITH CHECK(public.can_edit_workforce());
CREATE POLICY event_edit ON public.workforce_events FOR UPDATE TO authenticated USING(public.can_edit_workforce()) WITH CHECK(public.can_edit_workforce());
CREATE INDEX event_employee ON public.workforce_events(employee_uuid,event_date); CREATE INDEX event_date_type ON public.workforce_events(event_date,event_type);
CREATE VIEW public.workforce_summary WITH(security_invoker=true) AS SELECT count(*)::int total,count(*) FILTER(WHERE employment_status='Active')::int active,count(*) FILTER(WHERE employment_status='Inactive')::int inactive,count(*) FILTER(WHERE employment_status='On leave')::int on_leave FROM public.employees;
CREATE VIEW public.department_summary WITH(security_invoker=true) AS SELECT department,count(*)::int headcount FROM public.employees GROUP BY department;
CREATE VIEW public.event_summary WITH(security_invoker=true) AS SELECT count(*) FILTER(WHERE event_type='attendance')::int attendance_occurrences,coalesce(sum(hours) FILTER(WHERE event_type='overtime'),0) overtime_hours FROM public.workforce_events WHERE event_date>=date_trunc('month',current_date);
GRANT SELECT ON public.workforce_summary,public.department_summary,public.event_summary TO authenticated,service_role;
INSERT INTO public.employees(employee_id,first_name,last_name,work_email,department,job_title,supervisor,employment_status,hire_date,shift_assignment) VALUES
('HE-1001','Olivia','Bennett','olivia.bennett@example.com','Engineering','Electrical Engineer','James Wilson','Active','2022-03-14','Day shift'),
('HE-1002','James','Wilson','james.wilson@example.com','Engineering','Engineering Manager','Rebecca Hayes','Active','2019-07-08','Day shift'),
('HE-1003','Ethan','Brooks','ethan.brooks@example.com','Production','Production Technician','Michael Chen','Active','2023-01-23','Day shift'),
('HE-1004','Sophia','Martinez','sophia.martinez@example.com','Quality Assurance','Quality Inspector','Daniel Foster','Active','2021-09-06','Day shift'),
('HE-1005','Liam','Anderson','liam.anderson@example.com','Production','Assembly Technician','Michael Chen','Active','2024-02-12','Night shift'),
('HE-1006','Ava','Thompson','ava.thompson@example.com','Human Resources','HR Specialist','Rebecca Hayes','On leave','2020-11-16','Day shift'),
('HE-1007','Noah','Davis','noah.davis@example.com','Maintenance','Maintenance Technician','William Turner','Active','2022-06-20','Evening shift'),
('HE-1008','Isabella','Clark','isabella.clark@example.com','Supply Chain','Procurement Specialist','Charlotte Reed','Active','2023-05-08','Day shift'),
('HE-1009','Michael','Chen','michael.chen@example.com','Production','Production Supervisor','Rebecca Hayes','Active','2018-10-01','Day shift'),
('HE-1010','Emma','Parker','emma.parker@example.com','Engineering','Design Engineer','James Wilson','Active','2024-01-15','Day shift'),
('HE-1011','Lucas','Mitchell','lucas.mitchell@example.com','Production','Machine Operator','Michael Chen','Inactive','2021-04-12','Night shift'),
('HE-1012','Mia','Robinson','mia.robinson@example.com','Quality Assurance','Quality Analyst','Daniel Foster','Active','2022-08-22','Day shift'),
('HE-1013','Daniel','Foster','daniel.foster@example.com','Quality Assurance','Quality Manager','Rebecca Hayes','Active','2019-02-11','Day shift'),
('HE-1014','Charlotte','Reed','charlotte.reed@example.com','Supply Chain','Supply Chain Manager','Rebecca Hayes','Active','2020-05-18','Day shift'),
('HE-1015','William','Turner','william.turner@example.com','Maintenance','Maintenance Supervisor','Rebecca Hayes','Active','2019-11-04','Day shift'),
('HE-1016','Amelia','Collins','amelia.collins@example.com','Engineering','Process Engineer','James Wilson','Active','2023-03-06','Day shift'),
('HE-1017','Benjamin','Wright','benjamin.wright@example.com','Production','Assembly Technician','Michael Chen','On leave','2022-12-05','Evening shift'),
('HE-1018','Harper','Scott','harper.scott@example.com','Human Resources','HR Coordinator','Rebecca Hayes','Active','2024-06-10','Day shift'),
('HE-1019','Henry','Adams','henry.adams@example.com','Supply Chain','Logistics Coordinator','Charlotte Reed','Active','2021-07-19','Day shift'),
('HE-1020','Evelyn','Nelson','evelyn.nelson@example.com','Engineering','Test Engineer','James Wilson','Active','2023-09-11','Day shift'),
('HE-1021','Alexander','Hill','alexander.hill@example.com','Production','Production Technician','Michael Chen','Active','2024-03-18','Night shift'),
('HE-1022','Abigail','Young','abigail.young@example.com','Quality Assurance','Quality Inspector','Daniel Foster','Active','2022-04-25','Evening shift'),
('HE-1023','Sebastian','King','sebastian.king@example.com','Maintenance','Facilities Technician','William Turner','Inactive','2020-08-03','Day shift'),
('HE-1024','Rebecca','Hayes','rebecca.hayes@example.com','Human Resources','Facility HR Manager','','Active','2017-05-15','Day shift');