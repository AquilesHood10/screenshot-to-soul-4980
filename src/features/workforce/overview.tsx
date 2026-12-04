import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Building2, Users, Clock, CalendarCheck, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorkforceShell, PageHeading, DemoNotice } from "./shell";
import { Metrics } from "./directory";
import { TerminationReport } from "./termination-report";
import { canAdmin } from "./model";
import { summaryOptions } from "./queries";
export function Overview({
  demo = false,
  section = "overview",
}: {
  demo?: boolean;
  section?: "overview" | "departments" | "reports";
}) {
  const { data: s } = useSuspenseQuery(summaryOptions(demo));
  const titles = {
    overview: "Workforce overview",
    departments: "Departments",
    reports: "Workforce reports",
  };
  return (
    <WorkforceShell demo={demo} section={section} email={s.email} isAdmin={canAdmin(s.roles)}>
      <main className="page-content">
        <PageHeading
          eyebrow="WORKFORCE INTELLIGENCE"
          title={titles[section]}
          description={
            section === "departments"
              ? "Your people, organized by department."
              : section === "reports"
                ? "A current snapshot of your facility’s workforce."
                : "Your facility at a glance."
          }
          action={
            <Button asChild variant="outline">
              <Link to={demo ? "/employees" : "/workspace/employees"}>
                Employee directory
                <ArrowUpRight />
              </Link>
            </Button>
          }
        />
        {section !== "departments" && <Metrics summary={s} />}
        <div className="grid lg:grid-cols-[1.6fr_1fr] gap-8">
          <section>
            <div className="flex justify-between items-center pb-4 border-b border-border">
              <h2 className="font-semibold text-sm">Department headcount</h2>
              <span className="text-xs text-muted-foreground">
                {s.departments.length} departments
              </span>
            </div>
            <div>
              {s.departments.map((d) => (
                <div key={d.department} className="py-5 border-b border-border">
                  <div className="flex justify-between text-sm mb-3">
                    <span className="flex gap-2 items-center">
                      <Building2 size={15} className="text-muted-foreground" />
                      {d.department}
                    </span>
                    <span className="font-medium">
                      {d.headcount}
                      <span className="text-xs text-muted-foreground font-normal ml-2">
                        employees
                      </span>
                    </span>
                  </div>
                  <progress
                    className="w-full h-1.5"
                    max={Math.max(1, s.total)}
                    value={d.headcount}
                    aria-label={`${d.department} headcount`}
                  />
                </div>
              ))}
            </div>
          </section>
          <section>
            <h2 className="font-semibold text-sm pb-4 border-b border-border">
              {section === "departments" ? "Facility summary" : "This month"}
            </h2>
            {[
              {
                label: "Attendance occurrences",
                value: s.attendance_occurrences,
                icon: CalendarCheck,
              },
              { label: "Overtime hours", value: s.overtime_hours, icon: Clock },
            ].map((item) => (
              <div
                key={item.label}
                className="py-6 border-b border-border flex justify-between items-center"
              >
                <div className="text-sm flex gap-3 items-center">
                  <item.icon className="text-muted-foreground" size={18} />
                  {item.label}
                </div>
                <span className="font-semibold text-2xl">{item.value}</span>
              </div>
            ))}
            {s.attendance_occurrences === 0 && s.overtime_hours === 0 && (
              <p className="mt-4 text-xs text-muted-foreground">
                No attendance or overtime events recorded this month.
              </p>
            )}
            <div className="mt-10">
              <h3 className="text-sm font-medium mb-3">Record integrity</h3>
              <div className="text-xs text-muted-foreground space-y-3">
                <p className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-success" />
                  Unique employee IDs
                </p>
                <p className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-success" />
                  Department transfer history retained
                </p>
                <p className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-success" />
                  Role-based workforce access
                </p>
              </div>
            </div>
          </section>
        </div>
        {section === "reports" && <TerminationReport demo={demo} />}
        {demo && <DemoNotice />}
      </main>
    </WorkforceShell>
  );
}
