import { describe, expect, it } from "vitest";
import {
  canTerminate,
  canEdit,
  statuses,
  terminationSchema,
  terminationDateError,
  employeeSchema,
  filterSchema,
  defaultFilters,
} from "@/features/workforce/model";
const input = { employeeId: "12345678-1234-4234-8234-123456789012", terminationDate: "2026-12-03" };
describe("Employee termination rules", () => {
  it("includes Terminated alongside existing employment statuses", () =>
    expect(statuses).toEqual(["Active", "Inactive", "On leave", "Terminated"]));
  it("allows administrators and HR to process termination", () => {
    expect(canTerminate(["admin"])).toBe(true);
    expect(canTerminate(["hr"])).toBe(true);
  });
  it("denies managers, viewers, and unassigned accounts termination access", () => {
    expect(canTerminate(["manager"])).toBe(false);
    expect(canTerminate(["viewer"])).toBe(false);
    expect(canTerminate([])).toBe(false);
  });
  it("retains HR employee editing permissions", () => expect(canEdit(["hr"])).toBe(true));
  it("requires a valid termination date", () => {
    expect(terminationSchema.safeParse({ employeeId: input.employeeId }).success).toBe(false);
    expect(terminationSchema.safeParse({ ...input, terminationDate: "2026-02-30" }).success).toBe(
      false,
    );
  });
  it("accepts optional reason and notes", () =>
    expect(terminationSchema.parse(input)).toEqual({ ...input, reason: "", notes: "" }));
  it("retains supplied reason and notes", () =>
    expect(
      terminationSchema.parse({ ...input, reason: "Resignation", notes: "Voluntary departure" }),
    ).toEqual({ ...input, reason: "Resignation", notes: "Voluntary departure" }));
  it("rejects dates before employment began", () =>
    expect(terminationDateError("2026-01-01", "2026-02-01", "2026-12-03")).toBe(
      "Termination date cannot be before the hire date.",
    ));
  it("rejects future termination dates", () =>
    expect(terminationDateError("2026-12-04", "2020-01-01", "2026-12-03")).toBe(
      "Termination date cannot be in the future.",
    ));
  it("accepts a termination on the hire date", () =>
    expect(terminationDateError("2026-12-03", "2026-12-03", "2026-12-03")).toBe(""));
  it("supports a terminated directory filter and termination-date sort", () =>
    expect(
      filterSchema.parse({ ...defaultFilters, status: "Terminated", sort: "termination_date" }),
    ).toMatchObject({ status: "Terminated", sort: "termination_date" }));
});
