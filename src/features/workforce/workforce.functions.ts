import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { employeeSchema, filterSchema, employeeColumns, terminationSchema } from "./model";
export const listEmployees = createServerFn({ method: "POST" })
  .inputValidator(filterSchema)
  .handler(async ({ data: f }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    let query = supabaseAdmin.from("employees").select(employeeColumns, { count: "exact" });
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
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [workforce, depts, events] = await Promise.all([
      supabaseAdmin.from("workforce_summary").select("*").single(),
      supabaseAdmin
        .from("department_summary")
        .select("*")
        .order("headcount", { ascending: false }),
      supabaseAdmin.from("event_summary").select("*").single(),
    ]);
    for (const result of [workforce, depts, events])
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
      roles: ["admin" as const],
      email: "Open workspace",
    };
  });
export const saveEmployee = createServerFn({ method: "POST" })
  .inputValidator(z.object({ id: z.uuid().optional(), employee: employeeSchema }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const result = data.id
      ? await supabaseAdmin
          .from("employees")
          .update(data.employee)
          .eq("id", data.id)
          .select(employeeColumns)
          .single()
      : await supabaseAdmin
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
  .inputValidator(z.uuid())
  .handler(async ({ data: id }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [employee, history] = await Promise.all([
      supabaseAdmin.from("employees").select("*").eq("id", id).single(),
      supabaseAdmin
        .from("employee_history")
        .select("id,employee_uuid,action,old_record,new_record,created_at")
        .eq("employee_uuid", id)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    if (employee.error) throw new Error("Employee not found or access unavailable.");
    if (history.error) throw new Error(history.error.message);
    const termination =
      employee.data.employment_status === "Terminated"
        ? {
            termination_date: employee.data.termination_date,
            termination_reason: employee.data.termination_reason,
            termination_notes: employee.data.termination_notes,
            termination_processed_by: employee.data.termination_processed_by,
            termination_processed_by_email: employee.data.termination_processed_by_email,
            termination_recorded_at: employee.data.termination_recorded_at,
          }
        : null;
    return { employee: employee.data, history: history.data, termination };
  });

export const terminateEmployee = createServerFn({ method: "POST" })
  .inputValidator(terminationSchema)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing, error: fetchError } = await supabaseAdmin
      .from("employees")
      .select("id, department, hire_date, employment_status")
      .eq("id", data.employeeId)
      .single();
    if (fetchError || !existing) throw new Error("Employee not found.");
    if (existing.employment_status === "Terminated")
      throw new Error("This employee has already been terminated.");
    const { error } = await supabaseAdmin
      .from("employees")
      .update({
        employment_status: "Terminated",
        termination_date: data.terminationDate,
        termination_reason: data.reason.trim() || null,
        termination_notes: data.notes.trim() || null,
        termination_processed_by: "00000000-0000-0000-0000-000000000000",
        termination_processed_by_email: "Open workspace",
        termination_recorded_at: new Date().toISOString(),
        termination_department: existing.department,
      })
      .eq("id", data.employeeId);
    if (error) throw new Error(error.message);
    return { success: true };
  });
export const getTerminationReport = createServerFn({ method: "POST" })
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [months, departments] = await Promise.all([
      supabaseAdmin
        .from("termination_month_summary")
        .select("*")
        .order("termination_month", { ascending: false })
        .limit(120),
      supabaseAdmin
        .from("termination_department_summary")
        .select("*")
        .order("terminations", { ascending: false })
        .limit(100),
    ]);
    if (months.error || departments.error) throw new Error("Unable to load termination reports.");
    return { months: months.data, departments: departments.data };
  });
