import type { Employee, Filters } from "./model";
const people = [
  ["Olivia", "Bennett", "Engineering", "Electrical Engineer", "Active"],
  ["James", "Wilson", "Engineering", "Engineering Manager", "Active"],
  ["Ethan", "Brooks", "Production", "Production Technician", "Active"],
  ["Sophia", "Martinez", "Quality Assurance", "Quality Inspector", "Active"],
  ["Liam", "Anderson", "Production", "Assembly Technician", "Active"],
  ["Ava", "Thompson", "Human Resources", "HR Specialist", "On leave"],
  ["Noah", "Davis", "Maintenance", "Maintenance Technician", "Active"],
  ["Isabella", "Clark", "Supply Chain", "Procurement Specialist", "Active"],
  ["Michael", "Chen", "Production", "Production Supervisor", "Active"],
  ["Emma", "Parker", "Engineering", "Design Engineer", "Active"],
  ["Lucas", "Mitchell", "Production", "Machine Operator", "Inactive"],
  ["Mia", "Robinson", "Quality Assurance", "Quality Analyst", "Active"],
  ["Daniel", "Foster", "Quality Assurance", "Quality Manager", "Active"],
  ["Charlotte", "Reed", "Supply Chain", "Supply Chain Manager", "Active"],
  ["William", "Turner", "Maintenance", "Maintenance Supervisor", "Active"],
  ["Amelia", "Collins", "Engineering", "Process Engineer", "Active"],
  ["Benjamin", "Wright", "Production", "Assembly Technician", "On leave"],
  ["Harper", "Scott", "Human Resources", "HR Coordinator", "Active"],
  ["Henry", "Adams", "Supply Chain", "Logistics Coordinator", "Active"],
  ["Evelyn", "Nelson", "Engineering", "Test Engineer", "Active"],
  ["Alexander", "Hill", "Production", "Production Technician", "Active"],
  ["Abigail", "Young", "Quality Assurance", "Quality Inspector", "Active"],
  ["Sebastian", "King", "Maintenance", "Facilities Technician", "Inactive"],
  ["Rebecca", "Hayes", "Human Resources", "Facility HR Manager", "Active"],
];
export const demoEmployees: Employee[] = people.map((p, i) => ({
  id: `demo-${i + 1}`,
  employee_id: `HE-${1001 + i}`,
  first_name: p[0] ?? "",
  last_name: p[1] ?? "",
  department: p[2] ?? "",
  job_title: p[3] ?? "",
  employment_status: p[4] ?? "Active",
  work_email: `${p[0]?.toLowerCase()}.${p[1]?.toLowerCase()}@example.com`,
  supervisor:
    p[2] === "Production"
      ? "Michael Chen"
      : p[2] === "Engineering"
        ? "James Wilson"
        : "Rebecca Hayes",
  hire_date: `202${i % 5}-0${(i % 8) + 1}-15`,
  shift_assignment: i % 5 === 0 ? "Night shift" : "Day shift",
  created_at: "2026-12-03T08:00:00Z",
  updated_at: "2026-12-03T08:00:00Z",
  termination_date: null,
}));
export function filterDemo(f: Filters) {
  const filtered = demoEmployees.filter(
    (e) =>
      f.q
        .trim()
        .toLowerCase()
        .split(/\s+/)
        .every((q) =>
          `${e.first_name} ${e.last_name} ${e.employee_id}`.toLowerCase().includes(q),
        ) &&
      (f.department === "all" || e.department === f.department) &&
      (f.status === "all" || e.employment_status === f.status),
  );
  const key = f.sort === "name" ? "last_name" : f.sort === "id" ? "employee_id" : f.sort;
  filtered.sort((a, b) => (a[key] ?? "").localeCompare(b[key] ?? "") * (f.ascending ? 1 : -1));
  return {
    rows: filtered.slice((f.page - 1) * f.pageSize, f.page * f.pageSize),
    total: filtered.length,
  };
}
export const demoSummary = {
  total: 24,
  active: 20,
  inactive: 2,
  on_leave: 2,
  terminated: 0,
  attendance_occurrences: 0,
  overtime_hours: 0,
  departments: Array.from(new Set(demoEmployees.map((e) => e.department))).map((department) => ({
    department,
    headcount: demoEmployees.filter((e) => e.department === department).length,
  })),
  roles: [] as string[],
  email: "",
};
