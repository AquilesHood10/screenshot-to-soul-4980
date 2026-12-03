import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
const sql = readFileSync("drizzle/migrations/0003_employee_termination_tracking.sql", "utf8");
const privacy = readFileSync(
  "drizzle/migrations/0004_protect_termination_audit_identity.sql",
  "utf8",
);
describe("Persistent termination safeguards", () => {
  it("updates existing employee records rather than adding a duplicate table", () => {
    expect(sql).toContain("ALTER TABLE public.employees ADD COLUMN termination_date date");
    expect(sql).not.toMatch(/CREATE TABLE/);
  });
  it("requires termination date and trusted processing details", () =>
    expect(sql).toContain(
      "NEW.termination_date IS NULL OR NEW.termination_recorded_at IS NULL OR NEW.termination_processed_by IS NULL",
    ));
  it("blocks new shift assignments after termination", () =>
    expect(sql).toContain(
      "NEW.shift_assignment IS DISTINCT FROM OLD.shift_assignment THEN RAISE EXCEPTION 'Terminated employees cannot receive new shift assignments.'",
    ));
  it("keeps termination status immutable through normal editing", () =>
    expect(sql).toContain(
      "NEW.employment_status IS DISTINCT FROM OLD.employment_status THEN RAISE EXCEPTION",
    ));
  it("retains employee and historical event rows", () => {
    expect(sql).not.toMatch(/DELETE FROM public\.(employees|employee_history|workforce_events)/);
    expect(sql).toContain("'Employee terminated'");
  });
  it("revokes matching verified account roles without deleting accounts", () => {
    expect(sql).toContain(
      "DELETE FROM public.user_roles WHERE user_id IN(SELECT id FROM auth.users WHERE lower(email)=lower(e.work_email) AND email_confirmed_at IS NOT NULL)",
    );
    expect(sql).not.toContain("DELETE FROM auth.users");
  });
  it("excludes terminated employees from active totals and counts historical terminations separately", () => {
    expect(sql).toContain("count(*) FILTER(WHERE employment_status='Active')::int active");
    expect(sql).toContain("count(*) FILTER(WHERE employment_status='Terminated')::int terminated");
    expect(sql).toContain("count(*)::int total");
  });
  it("records actor identity and recorded time from the trusted session", () =>
    expect(sql).toContain(
      "termination_processed_by=auth.uid(),termination_processed_by_email=processor_email,termination_recorded_at=now()",
    ));
  it("does not expose termination notes in historical snapshots", () =>
    expect(
      sql.match(/to_jsonb\((?:OLD|NEW)\)-ARRAY\['termination_reason','termination_notes'/g),
    ).toHaveLength(2));
  it("restricts processor identity from ordinary history reads", () => {
    expect(privacy).toContain("REVOKE SELECT ON public.employee_history FROM authenticated");
    expect(privacy).toContain(
      "GRANT SELECT(id,employee_uuid,action,old_record,new_record,created_at)",
    );
    expect(privacy).not.toContain("GRANT SELECT(actor_id");
  });
});
