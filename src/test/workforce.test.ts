import { describe, it, expect } from "vitest";
import { canEdit, employeeSchema, defaultFilters, filterSchema } from "@/features/workforce/model";
import { filterDemo } from "@/features/workforce/demo";
const valid = {
  employee_id: " he-1500 ",
  first_name: "Jordan",
  last_name: "Taylor",
  work_email: "jordan.taylor@example.com",
  department: "Engineering",
  job_title: "Engineer",
  supervisor: "James Wilson",
  employment_status: "Active",
  hire_date: "2026-12-03",
  shift_assignment: "Day shift",
};
describe("Workforce rules", () => {
  it("normalizes employee IDs to prevent casing and whitespace duplicates", () =>
    expect(employeeSchema.parse(valid).employee_id).toBe("HE-1500"));
  it("allows managers and administrators to edit", () => {
    expect(canEdit(["manager"])).toBe(true);
    expect(canEdit(["admin"])).toBe(true);
  });
  it("does not allow viewers or unassigned accounts to edit", () => {
    expect(canEdit(["viewer"])).toBe(false);
    expect(canEdit([])).toBe(false);
  });
  it("rejects an employment status outside the supported three states", () =>
    expect(employeeSchema.safeParse({ ...valid, employment_status: "Deleted" }).success).toBe(
      false,
    ));
  it("searches by exact employee ID", () => {
    const result = filterDemo({ ...defaultFilters, q: "HE-1001" });
    expect(result.total).toBe(1);
    expect(result.rows[0]?.first_name).toBe("Olivia");
  });
  it("filters inactive employees", () => {
    const result = filterDemo({ ...defaultFilters, status: "Inactive" });
    expect(result.total).toBe(2);
    expect(result.rows.map((e) => e.employee_id).sort()).toEqual(["HE-1011", "HE-1023"]);
  });
  it("filters department headcount", () =>
    expect(filterDemo({ ...defaultFilters, department: "Engineering" }).total).toBe(5));
  it("paginates without loading the entire result into the table", () => {
    const a = filterDemo(defaultFilters);
    const b = filterDemo({ ...defaultFilters, page: 2 });
    expect(a.rows).toHaveLength(10);
    expect(b.rows).toHaveLength(10);
    expect(a.total).toBe(24);
    expect(a.rows.some((e) => b.rows.some((second) => second.id === e.id))).toBe(false);
  });
  it("caps supported page sizes at fifty", () =>
    expect(filterSchema.safeParse({ ...defaultFilters, pageSize: 501 }).success).toBe(false));
});
