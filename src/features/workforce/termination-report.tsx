import { useState, Suspense } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, ArrowUpRight, UserMinus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { terminationReportOptions, employeesOptions } from "./queries";
import { defaultFilters, formatDate } from "./model";
export function TerminationReport({ demo }: { demo: boolean }) {
  const { data } = useSuspenseQuery(terminationReportOptions(demo));
  const [page, setPage] = useState(1);
  return (
    <section className="mt-10 border-t border-border pt-8">
      <h2 className="text-lg font-semibold flex gap-2 items-center mb-6">
        <UserMinus size={18} />
        Termination reporting
      </h2>
      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <h3 className="text-sm font-medium mb-4">Terminations by month</h3>
          {data.months.length ? (
            data.months.map((row) => (
              <div
                key={row.termination_month}
                className="border-b border-border py-3 flex justify-between text-sm"
              >
                <span>
                  {row.termination_month
                    ? new Intl.DateTimeFormat("en-US", {
                        month: "long",
                        year: "numeric",
                        timeZone: "UTC",
                      }).format(new Date(row.termination_month))
                    : "—"}
                </span>
                <span>{row.terminations}</span>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No recorded terminations.</p>
          )}
        </div>
        <div>
          <h3 className="text-sm font-medium mb-4">Terminations by department</h3>
          {data.departments.length ? (
            data.departments.map((row) => (
              <div
                key={row.department}
                className="border-b border-border py-3 flex justify-between text-sm"
              >
                <span>{row.department}</span>
                <span>{row.terminations}</span>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No recorded terminations.</p>
          )}
        </div>
      </div>
      <h3 className="text-sm font-medium mt-8 mb-4">Former employees</h3>
      <Suspense
        fallback={<p className="text-sm text-muted-foreground">Loading historical records…</p>}
      >
        <FormerEmployees demo={demo} page={page} onPage={setPage} />
      </Suspense>
    </section>
  );
}
function FormerEmployees({
  demo,
  page,
  onPage,
}: {
  demo: boolean;
  page: number;
  onPage: (p: number) => void;
}) {
  const { data } = useSuspenseQuery(
    employeesOptions(demo, {
      ...defaultFilters,
      status: "Terminated",
      sort: "termination_date",
      ascending: false,
      page,
    }),
  );
  const pages = Math.max(1, Math.ceil(data.total / 10));
  return (
    <>
      <div className="overflow-x-auto">
        <table className="employee-table">
          <thead>
            <tr>
              <th>EMPLOYEE</th>
              <th>EMPLOYEE ID</th>
              <th>DEPARTMENT</th>
              <th>TERMINATION DATE</th>
              <th>EMPLOYMENT HISTORY</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((e) => (
              <tr key={e.id}>
                <td>
                  {e.first_name} {e.last_name}
                </td>
                <td>{e.employee_id}</td>
                <td>{e.department}</td>
                <td>{e.termination_date ? formatDate(e.termination_date) : "—"}</td>
                <td>
                  <Button asChild variant="link" size="sm">
                    <Link
                      to={demo ? "/employees/$employeeId" : "/workspace/employees/$employeeId"}
                      params={{ employeeId: e.id }}
                    >
                      View history
                      <ArrowUpRight />
                    </Link>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.rows.length === 0 && (
        <p className="text-sm text-muted-foreground py-6">No terminated employee records.</p>
      )}
      <div className="flex justify-between items-center gap-3 mt-4">
        <span className="text-xs text-muted-foreground">
          {data.total} historical termination records
        </span>
        <div className="flex gap-2 items-center">
          <Button
            variant="outline"
            size="icon"
            title="Previous former employees"
            aria-label="Previous former employees"
            disabled={page === 1}
            onClick={() => onPage(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <span className="text-xs">
            {page} / {pages}
          </span>
          <Button
            variant="outline"
            size="icon"
            title="Next former employees"
            aria-label="Next former employees"
            disabled={page >= pages}
            onClick={() => onPage(page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </>
  );
}
