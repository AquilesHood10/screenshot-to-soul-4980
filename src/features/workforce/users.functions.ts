import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const roleSchema = z.enum(["admin", "hr", "manager", "viewer"]);

export type AdminUserRow = {
  id: string;
  email: string;
  role: "admin" | "hr" | "manager" | "viewer" | null;
  emailConfirmed: boolean;
  terminated: boolean;
  status: "Active" | "Pending request" | "No role" | "Unverified" | "Terminated";
  createdAt: string;
  lastSignInAt: string | null;
};

export const listAdminUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const allowed = await context.supabase.rpc("can_admin_workforce");
    if (allowed.error || !allowed.data) {
      throw new Error("Only authorized administrators can manage user permissions.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [authRes, rolesRes, terminatedRes, requestsRes, auditRes] = await Promise.all([
      supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 }),
      supabaseAdmin.from("user_roles").select("user_id, role"),
      context.supabase
        .from("employees")
        .select("work_email")
        .eq("employment_status", "Terminated"),
      context.supabase
        .from("access_requests")
        .select("id, user_id, email, note, status, assigned_role, reviewed_by_email, reviewed_at, created_at")
        .order("created_at", { ascending: false })
        .limit(200),
      context.supabase
        .from("role_audit_log")
        .select("id, target_user_id, target_email, actor_email, action, previous_role, new_role, details, created_at")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    if (authRes.error) throw new Error("Unable to load registered users.");
    if (rolesRes.error) throw new Error(rolesRes.error.message);
    if (terminatedRes.error) throw new Error(terminatedRes.error.message);
    if (requestsRes.error) throw new Error(requestsRes.error.message);
    if (auditRes.error) throw new Error(auditRes.error.message);

    const roleByUser = new Map<string, "admin" | "hr" | "manager" | "viewer">();
    for (const r of rolesRes.data ?? []) {
      roleByUser.set(r.user_id, r.role);
    }
    const terminatedEmails = new Set(
      (terminatedRes.data ?? []).map((e) => e.work_email.trim().toLowerCase()),
    );
    const pendingByUser = new Set(
      (requestsRes.data ?? []).filter((r) => r.status === "pending").map((r) => r.user_id),
    );

    const users: AdminUserRow[] = (authRes.data.users ?? [])
      .map((u) => {
        const email = (u.email ?? "").toLowerCase();
        const emailConfirmed = Boolean(u.email_confirmed_at);
        const terminated = emailConfirmed && terminatedEmails.has(email);
        const role = roleByUser.get(u.id) ?? null;
        const status: AdminUserRow["status"] = terminated
          ? "Terminated"
          : role
            ? "Active"
            : !emailConfirmed
              ? "Unverified"
              : pendingByUser.has(u.id)
                ? "Pending request"
                : "No role";
        return {
          id: u.id,
          email,
          role,
          emailConfirmed,
          terminated,
          status,
          createdAt: u.created_at,
          lastSignInAt: u.last_sign_in_at ?? null,
        };
      })
      .sort((a, b) => a.email.localeCompare(b.email));

    return {
      users,
      requests: requestsRes.data ?? [],
      auditLog: auditRes.data ?? [],
      currentUserId: context.userId,
    };
  });

export const assignUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ userId: z.uuid(), role: roleSchema }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("admin_assign_user_role", {
      _target_user_id: data.userId,
      _role: data.role,
    });
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const revokeUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.uuid())
  .handler(async ({ data: userId, context }) => {
    const { error } = await context.supabase.rpc("admin_revoke_user_role", {
      _target_user_id: userId,
    });
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const reviewAccessRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      requestId: z.uuid(),
      decision: z.enum(["approved", "rejected"]),
      role: roleSchema.optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("admin_review_access_request", {
      _request_id: data.requestId,
      _decision: data.decision,
      ...(data.role ? { _role: data.role } : {}),
    });
    if (error) throw new Error(error.message);
    return { success: true };
  });

export const getMyAccessRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("access_requests")
      .select("id, email, note, status, assigned_role, created_at, reviewed_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  });

export const submitAccessRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ note: z.string().trim().max(500).default("") }))
  .handler(async ({ data, context }) => {
    const { data: requestId, error } = await context.supabase.rpc("submit_access_request", {
      _note: data.note,
    });
    if (error) throw new Error(error.message);
    return { id: requestId };
  });