import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { employeeSchema, filterSchema, employeeColumns, terminationSchema } from "./model";
export const listEmployees = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(filterSchema)
  .handler(async ({ data: f, context }) => {
    const allowed = await context.supabase.rpc("can_read_workforce");
    if (allowed.error || !allowed.data)
      throw new Error("Your account is awaiting workforce access. Contact your administrator.");
    let query = context.supabase.from("employees").select(employeeColumns, { count: "exact" });
    for (const word of f.q.trim().split(/\s+/).filter(Boolean)) {
      const safe = word.replace(/[^\p{L}\p{N}\s-]/gu, "");
      if (safe)
        query = query.or(
          `first_name.ilike.%${safe}%,last_name.ilike.%${safe}%,employee_id.ilike.%${safe}%`,
        );
    }
    if (f.department !== "all") query = query.eq("department", f.department);
    if (f.status !== "all") query = query.eq("employment_status", f.status);
    const column = f.sort === "name" ? "last_name" : f.sort === "id" ? "employee_id" : f.sort;
    const { data, error, count } = await query
      .order(column, { ascending: f.ascending })
      .order("id")
      .range((f.page - 1) * f.pageSize, f.page * f.pageSize - 1);
    if (error) throw new Error(error.message);
    return { rows: data, total: count ?? 0 };
  });
export const getSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [workforce, depts, events, roles] = await Promise.all([
      context.supabase.from("workforce_summary").select("*").single(),
      context.supabase
        .from("department_summary")
        .select("*")
        .order("headcount", { ascending: false }),
      context.supabase.from("event_summary").select("*").single(),
      context.supabase.from("user_roles").select("role").eq("user_id", context.userId),
    ]);
    for (const result of [workforce, depts, events, roles])
      if (result.error) throw new Error(result.error.message);
    return {
      total: workforce.data?.total ?? 0,
      active: workforce.data?.active ?? 0,
      inactive: workforce.data?.inactive ?? 0,
      on_leave: workforce.data?.on_leave ?? 0,
      terminated: workforce.data?.terminated ?? 0,
      attendance_occurrences: events.data?.attendance_occurrences ?? 0,
      overtime_hours: events.data?.overtime_hours ?? 0,
      departments: (depts.data ?? []).map((d) => ({
        department: d.department ?? "",
        headcount: d.headcount ?? 0,
      })),
      roles: (roles.data ?? []).map((r) => r.role),
      email: typeof context.claims["email"] === "string" ? context.claims["email"] : "",
    };
  });
export const saveEmployee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid().optional(), employee: employeeSchema }))
  .handler(async ({ data, context }) => {
    const result = data.id
      ? await context.supabase
          .from("employees")
          .update(data.employee)
          .eq("id", data.id)
          .select(employeeColumns)
          .single()
      : await context.supabase
          .from("employees")
          .insert(data.employee)
          .select(employeeColumns)
          .single();
    if (result.error)
      throw new Error(
        result.error.code === "23505"
          ? "This employee ID already exists. Use a unique employee ID."
          : result.error.message,
      );
    return result.data;
  });
export const getEmployee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.uuid())
  .handler(async ({ data: id, context }) => {
    const [employee, history] = await Promise.all([
      context.supabase.from("employees").select(employeeColumns).eq("id", id).single(),
      context.supabase
        .from("employee_history")
        .select("id,employee_uuid,action,old_record,new_record,created_at")
        .eq("employee_uuid", id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    if (employee.error) throw new Error("Employee not found or access unavailable.");
    if (history.error) throw new Error(history.error.message);
    const access = await context.supabase.rpc("can_terminate_workforce");
    if (access.error) throw new Error("Unable to check termination access.");
    let termination = null;
    if (access.data && employee.data.employment_status === "Terminated") {
      const details = await context.supabase.rpc("get_termination_details", { _employee_id: id });
      if (details.error) throw new Error("Unable to load termination information.");
      termination = details.data[0] ?? null;
    }
    return { employee: employee.data, history: history.data, termination };
  });

export const terminateEmployee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(terminationSchema)
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("terminate_employee", {
      _employee_id: data.employeeId,
      _termination_date: data.terminationDate,
      _reason: data.reason,
      _notes: data.notes,
    });
    if (error) throw new Error(error.message);
    return { success: true };
  });
export const getTerminationReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [months, departments] = await Promise.all([
      context.supabase
        .from("termination_month_summary")
        .select("*")
        .order("termination_month", { ascending: false })
        .limit(120),
      context.supabase
        .from("termination_department_summary")
        .select("*")
        .order("terminations", { ascending: false })
        .limit(100),
    ]);
    if (months.error || departments.error) throw new Error("Unable to load termination reports.");
    return { months: months.data, departments: departments.data };
  });
