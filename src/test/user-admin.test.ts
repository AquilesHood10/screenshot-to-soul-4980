import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { canAdmin, appRoles } from "@/features/workforce/model";

const migrationSql = readFileSync("drizzle/migrations/0005_user_administration_module.sql", "utf8");

describe("User administration rules", () => {
  it("restricts admin permission helper strictly to admin role", () => {
    expect(canAdmin(["admin"])).toBe(true);
    expect(canAdmin(["hr"])).toBe(false);
    expect(canAdmin(["manager"])).toBe(false);
    expect(canAdmin(["viewer"])).toBe(false);
    expect(canAdmin([])).toBe(false);
  });

  it("supports all four existing application roles", () => {
    expect(appRoles).toEqual(["admin", "hr", "manager", "viewer"]);
  });

  it("enforces database security invariants in the user administration migration", () => {
    expect(migrationSql).toContain("CREATE TABLE public.access_requests");
    expect(migrationSql).toContain("CREATE TABLE public.role_audit_log");
    expect(migrationSql).toContain("ENABLE ROW LEVEL SECURITY");
    expect(migrationSql).toContain("Cannot demote the last active administrator.");
    expect(migrationSql).toContain("Cannot remove the last active administrator.");
    expect(migrationSql).toContain("Terminated employees cannot request application access.");
    expect(migrationSql).toContain("Terminated employees cannot be assigned application access.");
    expect(migrationSql).toContain("Please verify your email address before requesting workspace access.");
    expect(migrationSql).toContain("REVOKE EXECUTE ON FUNCTION public.admin_assign_user_role");
    expect(migrationSql).toContain("REVOKE EXECUTE ON FUNCTION public.admin_revoke_user_role");
    expect(migrationSql).toContain("REVOKE EXECUTE ON FUNCTION public.admin_review_access_request");
    expect(migrationSql).toContain("REVOKE EXECUTE ON FUNCTION public.submit_access_request");
  });
});