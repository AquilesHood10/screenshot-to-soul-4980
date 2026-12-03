import { z } from "zod";
import type { Tables } from "@/integrations/supabase/types";
export type Employee = Tables<"employees">;
export const departments = [
  "Engineering",
  "Production",
  "Quality Assurance",
  "Human Resources",
  "Maintenance",
  "Supply Chain",
];
export const statuses = ["Active", "Inactive", "On leave"] as const;
export const employeeSchema = z.object({
  employee_id: z
    .string()
    .trim()
    .min(1)
    .max(30)
    .transform((v) => v.toUpperCase()),
  first_name: z.string().trim().min(1).max(80),
  last_name: z.string().trim().min(1).max(80),
  work_email: z.email(),
  department: z.string().min(1).max(100),
  job_title: z.string().trim().min(1).max(100),
  supervisor: z.string().max(160),
  employment_status: z.enum(statuses),
  hire_date: z.iso.date(),
  shift_assignment: z.enum(["Day shift", "Evening shift", "Night shift"]),
});
export type EmployeeInput = z.input<typeof employeeSchema>;
export const filterSchema = z.object({
  q: z.string().max(100).default(""),
  department: z.string().max(100).default("all"),
  status: z.enum(["all", ...statuses]).default("all"),
  sort: z.enum(["name", "id", "department", "hire_date"]).default("name"),
  ascending: z.boolean().default(true),
  page: z.number().int().min(1).default(1),
  pageSize: z.union([z.literal(10), z.literal(25), z.literal(50)]).default(10),
});
export type Filters = z.infer<typeof filterSchema>;
export const defaultFilters: Filters = filterSchema.parse({});
export const canEdit = (roles: string[]) => roles.includes("admin") || roles.includes("manager");
export function initials(e: Employee) {
  return `${e.first_name.slice(0, 1)}${e.last_name.slice(0, 1)}`;
}
export function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
}
