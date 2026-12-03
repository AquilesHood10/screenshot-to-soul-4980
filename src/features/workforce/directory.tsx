import { useEffect, useState, Suspense } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Users,
  UserCheck,
  UserMinus,
  Coffee,
  Plus,
  Search,
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Download,
  SlidersHorizontal,
  X,
  Pencil,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WorkforceShell, PageHeading, DemoNotice } from "./shell";
import { EmployeeEditor } from "./editor";
import { employeesOptions, summaryOptions } from "./queries";
import {
  canAdmin,
  canEdit,
  defaultFilters,
  departments,
  formatDate,
  initials,
  type Employee,
  type Filters,
} from "./model";
export function Status({ status }: { status: string }) {
  return (
    <span
      className={`status-pill ${status === "Active" ? "bg-success-soft text-success" : status === "On leave" ? "bg-warning-soft text-warning" : status === "Terminated" ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}
    >
      {status === "On leave" ? "On Leave" : status}
    </span>
  );
}
export function Metrics({
  summary,
}: {
  summary: {
    total: number;
    active: number;
    inactive: number;
    on_leave: number;
    terminated: number;
  };
}) {
  const cards = [
    {
      label: "Historical employees",
      value: summary.total,
      icon: Users,
      note: "All employee records retained",
      color: "text-foreground",
    },
    {
      label: "Active employees",
      value: summary.active,
      icon: UserCheck,
      note: "Currently in the workforce",
      color: "text-success",
    },
    {
      label: "On leave",
      value: summary.on_leave,
      icon: Coffee,
      note: "Temporarily away",
      color: "text-warning",
    },
    {
      label: "Terminated employees",
      value: summary.terminated,
      icon: UserMinus,
      note: "Historical records retained",
      color: "text-muted-foreground",
    },
  ];
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 mb-7">
      {cards.map((c) => (
        <div className="metric-card" key={c.label}>
          <div className="flex justify-between gap-2">
            <span className="text-xs text-muted-foreground">{c.label}</span>
            <c.icon size={16} className={c.color} />
          </div>
          <div className="text-[32px] font-semibold my-2">{c.value.toLocaleString()}</div>
          <p className="text-[10px] sm:text-[11px] text-muted-foreground">{c.note}</p>
        </div>
      ))}
    </div>
  );
}
export function Directory({ demo = false }: { demo?: boolean }) {
  const { data: summary } = useSuspenseQuery(summaryOptions(demo));
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<Employee | "new" | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setFilters((f) => ({ ...f, q: search, page: 1 })), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const editable = !demo && canEdit(summary.roles);
  function update(part: Partial<Filters>) {
    setFilters((f) => ({ ...f, ...part, page: 1 }));
  }
  return (
    <WorkforceShell demo={demo} email={summary.email} isAdmin={canAdmin(summary.roles)}>
      <main className="page-content">
        <PageHeading
          eyebrow="YOUR PEOPLE, CONNECTED"
          title="Employee directory"
          description="A single source of truth for your workforce."
          action={
            editable ? (
              <Button onClick={() => setEditor("new")}>
                <Plus />
                Add employee
              </Button>
            ) : demo ? (
              <Button asChild>
                <Link to="/auth">
                  <Plus />
                  Add employee
                </Link>
              </Button>
            ) : undefined
          }
        />
        <Metrics summary={summary} />
        <section className="bg-card border border-border rounded-md overflow-hidden">
          <div className="p-5 flex justify-between items-center gap-3 border-b border-border">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold">All employees</h2>
              <span className="bg-muted text-muted-foreground text-[10px] rounded px-2 py-0.5">
                {summary.total}
              </span>
            </div>
            <span className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="size-1.5 rounded-full bg-success" />
              {demo ? "Sample records" : "Live workforce data"}
            </span>
          </div>
          <div className="flex flex-wrap gap-3 p-4 sm:p-5">
            <div className="relative grow min-w-40 sm:max-w-sm">
              <Search className="absolute left-3 top-2.5 text-muted-foreground" size={16} />
              <Input
                aria-label="Search employees"
                placeholder="Search by name or employee ID…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-background text-xs"
              />
            </div>
            <select
              aria-label="Filter by department"
              className="filter-select flex-1 sm:flex-none"
              value={filters.department}
              onChange={(e) => update({ department: e.target.value })}
            >
              <option value="all">All departments</option>
              {departments.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
            <select
              aria-label="Filter by employment status"
              className="filter-select flex-1 sm:flex-none"
              value={filters.status}
              onChange={(e) => update({ status: e.target.value as Filters["status"] })}
            >
              <option value="all">All statuses</option>
              <option>Active</option>
              <option value="On leave">On Leave</option>
              <option>Inactive</option>
              <option>Terminated</option>
            </select>
            <div className="flex gap-1 items-center ml-auto">
              <select
                aria-label="Sort employees"
                className="filter-select"
                value={filters.sort}
                onChange={(e) => update({ sort: e.target.value as Filters["sort"] })}
              >
                <option value="name">Name</option>
                <option value="id">Employee ID</option>
                <option value="department">Department</option>
                <option value="hire_date">Hire date</option>
              </select>
              <Button
                title={filters.ascending ? "Sort descending" : "Sort ascending"}
                aria-label={filters.ascending ? "Sort descending" : "Sort ascending"}
                variant="outline"
                size="icon"
                onClick={() => update({ ascending: !filters.ascending })}
              >
                <ArrowDownUp />
              </Button>
            </div>
            {(filters.department !== "all" || filters.status !== "all" || search) && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setSearch("");
                  setFilters(defaultFilters);
                }}
              >
                <X />
                Clear
              </Button>
            )}
          </div>
          <Suspense
            fallback={
              <div className="p-12 text-center text-muted-foreground text-sm">
                Loading employees…
              </div>
            }
          >
            <EmployeeTable
              demo={demo}
              filters={filters}
              onPage={(page) => setFilters((f) => ({ ...f, page }))}
              onPageSize={(pageSize) => update({ pageSize })}
              onEdit={editable ? setEditor : undefined}
            />
          </Suspense>
        </section>
        {demo && <DemoNotice />}
        <div className="mt-7 flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-2">
            <Users size={14} /> Workforce records · Main facility
          </span>
          <span>Employee information is access-controlled</span>
        </div>
      </main>
      {editor && (
        <EmployeeEditor
          open
          onClose={() => setEditor(null)}
          {...(editor === "new" ? {} : { employee: editor })}
        />
      )}
    </WorkforceShell>
  );
}
function EmployeeTable({
  demo,
  filters,
  onPage,
  onPageSize,
  onEdit,
}: {
  demo: boolean;
  filters: Filters;
  onPage: (page: number) => void;
  onPageSize: (size: Filters["pageSize"]) => void;
  onEdit?: ((e: Employee) => void) | undefined;
}) {
  const { data } = useSuspenseQuery(employeesOptions(demo, filters));
  const pages = Math.max(1, Math.ceil(data.total / filters.pageSize));
  return (
    <>
      <div className="overflow-x-auto">
        <table className="employee-table">
          <thead>
            <tr>
              <th>EMPLOYEE</th>
              <th>EMPLOYEE ID</th>
              <th>DEPARTMENT</th>
              <th>JOB TITLE</th>
              <th>STATUS</th>
              <th>SHIFT</th>
              <th>TERMINATION DATE</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {data.rows.map((e) => (
              <tr key={e.id}>
                <td>
                  <Link
                    to={demo ? "/employees/$employeeId" : "/workspace/employees/$employeeId"}
                    params={{ employeeId: e.id }}
                    className="flex items-center gap-3 group"
                  >
                    <span className="avatar-initials">{initials(e)}</span>
                    <span>
                      <span className="block text-[13px] font-medium group-hover:text-primary">
                        {e.first_name} {e.last_name}
                      </span>
                      <span className="block text-[11px] text-muted-foreground mt-0.5">
                        {e.work_email}
                      </span>
                    </span>
                  </Link>
                </td>
                <td className="text-muted-foreground text-xs">{e.employee_id}</td>
                <td>
                  <span className="text-xs">{e.department}</span>
                </td>
                <td className="text-muted-foreground text-xs">{e.job_title}</td>
                <td>
                  <Status status={e.employment_status} />
                </td>
                <td className="text-muted-foreground text-xs">
                  {e.employment_status === "Terminated" ? "—" : e.shift_assignment}
                </td>
                <td className="text-muted-foreground text-xs">
                  {e.termination_date ? formatDate(e.termination_date) : "—"}
                </td>
                <td>
                  {onEdit ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${e.first_name} ${e.last_name}`}
                      title="Edit employee"
                      onClick={() => onEdit(e)}
                    >
                      <Pencil size={14} />
                    </Button>
                  ) : (
                    <Button asChild size="icon" variant="ghost" title="View employee">
                      <Link
                        to={demo ? "/employees/$employeeId" : "/workspace/employees/$employeeId"}
                        params={{ employeeId: e.id }}
                        aria-label={`View ${e.first_name} ${e.last_name}`}
                      >
                        <ArrowUpRight size={14} />
                      </Link>
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.rows.length === 0 && (
          <div className="py-16 text-center">
            <Search className="mx-auto text-muted-foreground mb-3" />
            <p className="text-sm font-medium">No employees found</p>
            <p className="text-xs text-muted-foreground mt-2">
              No records match the current search and filters.
            </p>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4">
        <span className="text-[11px] text-muted-foreground">
          Showing {data.total === 0 ? 0 : (filters.page - 1) * filters.pageSize + 1}–
          {Math.min(filters.page * filters.pageSize, data.total)} of {data.total} employees
        </span>
        <div className="flex items-center gap-2">
          <select
            aria-label="Rows per page"
            value={filters.pageSize}
            onChange={(e) => onPageSize(Number(e.target.value) as Filters["pageSize"])}
            className="filter-select text-xs"
          >
            <option value={10}>10 per page</option>
            <option value={25}>25 per page</option>
            <option value={50}>50 per page</option>
          </select>
          <Button
            variant="outline"
            size="icon"
            disabled={filters.page === 1}
            title="Previous page"
            aria-label="Previous page"
            onClick={() => onPage(filters.page - 1)}
          >
            <ChevronLeft />
          </Button>
          <span className="text-xs px-1">
            {filters.page} / {pages}
          </span>
          <Button
            variant="outline"
            size="icon"
            disabled={filters.page >= pages}
            title="Next page"
            aria-label="Next page"
            onClick={() => onPage(filters.page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </>
  );
}
