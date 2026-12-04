import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Pencil,
  Mail,
  Clock,
  Building2,
  User,
  Calendar,
  ShieldCheck,
  UserMinus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorkforceShell, DemoNotice } from "./shell";
import { profileOptions, summaryOptions } from "./queries";
import { EmployeeEditor } from "./editor";
import { canAdmin, canEdit, canTerminate, initials, formatDate } from "./model";
import { TerminationForm } from "./termination-form";
import { Status } from "./directory";
export function EmployeeProfile({ demo = false, id }: { demo?: boolean; id: string }) {
  const {
    data: { employee: e, history, termination },
  } = useSuspenseQuery(profileOptions(demo, id));
  const { data: summary } = useSuspenseQuery(summaryOptions(demo));
  const [edit, setEdit] = useState(false);
  const [terminate, setTerminate] = useState(false);
  const info = [
    { label: "Employee ID", value: e.employee_id, icon: User },
    { label: "Department", value: e.department, icon: Building2 },
    { label: "Job title", value: e.job_title, icon: User },
    { label: "Supervisor", value: e.supervisor || "Not assigned", icon: User },
    { label: "Hire date", value: formatDate(e.hire_date), icon: Calendar },
    {
      label: e.employment_status === "Terminated" ? "Last shift assignment" : "Shift assignment",
      value: e.shift_assignment,
      icon: Clock,
    },
  ];
  return (
    <WorkforceShell demo={demo} email={summary.email} isAdmin={canAdmin(summary.roles)}>
      <main className="page-content">
        <Link
          to={demo ? "/employees" : "/workspace/employees"}
          className="text-xs text-muted-foreground flex gap-2 items-center mb-8"
        >
          <ArrowLeft size={14} />
          Employee directory
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-8">
          <div className="flex items-center gap-5">
            <span className="avatar-initials !size-16 !text-xl">{initials(e)}</span>
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-semibold">
                  {e.first_name} {e.last_name}
                </h1>
                <Status status={e.employment_status} />
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                {e.job_title} · {e.department}
              </p>
              <a
                href={`mailto:${e.work_email}`}
                className="text-xs flex items-center gap-2 mt-2 text-muted-foreground"
              >
                <Mail size={12} />
                {e.work_email}
              </a>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {!demo && canTerminate(summary.roles) && e.employment_status !== "Terminated" && (
              <Button variant="destructive" onClick={() => setTerminate(true)}>
                <UserMinus />
                Terminate employee
              </Button>
            )}
            {!demo && canEdit(summary.roles) && (
              <Button onClick={() => setEdit(true)}>
                <Pencil />
                Edit employee
              </Button>
            )}
          </div>
        </div>
        <div className="grid lg:grid-cols-[1.4fr_1fr] gap-10 mt-8">
          <section>
            <h2 className="text-base font-semibold mb-6">Employment details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-8 gap-x-5">
              {info.map((i) => (
                <div key={i.label}>
                  <p className="text-[11px] text-muted-foreground flex items-center gap-2 mb-2">
                    <i.icon size={13} />
                    {i.label}
                  </p>
                  <p className="text-sm font-medium">{i.value}</p>
                </div>
              ))}
            </div>
            {e.employment_status === "Terminated" && (
              <section className="mt-9 border-t border-border pt-6">
                <h2 className="text-base font-semibold mb-5 flex items-center gap-2">
                  <UserMinus size={16} className="text-destructive" />
                  Termination information
                </h2>
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <p className="text-xs text-muted-foreground mb-2">Termination date</p>
                    <p className="text-sm font-medium">
                      {e.termination_date ? formatDate(e.termination_date) : "Not recorded"}
                    </p>
                  </div>
                  {termination && (
                    <>
                      <div>
                        <p className="text-xs text-muted-foreground mb-2">Processed by</p>
                        <p className="text-sm break-all">
                          {termination.termination_processed_by_email}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-2">
                          Date termination was recorded
                        </p>
                        <p className="text-sm">
                          {termination.termination_recorded_at
                            ? formatDate(termination.termination_recorded_at)
                            : "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-2">Termination reason</p>
                        <p className="text-sm break-words">
                          {termination.termination_reason || "Not provided"}
                        </p>
                      </div>
                      <div className="sm:col-span-2">
                        <p className="text-xs text-muted-foreground mb-2">Termination notes</p>
                        <p className="text-sm whitespace-pre-wrap break-words">
                          {termination.termination_notes || "Not provided"}
                        </p>
                      </div>
                    </>
                  )}
                </div>
                <p className="mt-5 text-xs text-muted-foreground">
                  Historical records retained · New shift assignments blocked
                </p>
              </section>
            )}
            <div className="mt-10 border-t border-border pt-5 text-xs text-muted-foreground space-y-2">
              <p>Created {formatDate(e.created_at)}</p>
              <p>Last updated {formatDate(e.updated_at)}</p>
            </div>
          </section>
          <section className="lg:border-l lg:border-border lg:pl-8">
            <h2 className="text-base font-semibold mb-6 flex items-center gap-2">
              <Clock size={16} />
              Employee history
            </h2>
            {history.length === 0 ? (
              <div className="text-sm text-muted-foreground">
                Fictional sample employee · No recorded changes
              </div>
            ) : (
              <div className="space-y-5">
                {history.map((h) => (
                  <div key={h.id} className="border-l-2 border-border pl-4">
                    <p className="text-sm font-medium">{h.action}</p>
                    {h.action === "Department transfer" && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {typeof h.old_record === "object" &&
                        h.old_record !== null &&
                        !Array.isArray(h.old_record)
                          ? String(h.old_record["department"] ?? "")
                          : ""}{" "}
                        →{" "}
                        {typeof h.new_record === "object" &&
                        h.new_record !== null &&
                        !Array.isArray(h.new_record)
                          ? String(h.new_record["department"] ?? "")
                          : ""}
                      </p>
                    )}
                    <p className="text-[11px] text-muted-foreground mt-1.5">
                      {formatDate(h.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
            <p className="text-[11px] text-muted-foreground flex gap-2 items-center mt-8">
              <ShieldCheck size={13} />
              Historical records are preserved.
            </p>
          </section>
        </div>
        {demo && <DemoNotice />}
      </main>
      {terminate && (
        <TerminationForm
          employee={e}
          processedBy={summary.email}
          onClose={() => setTerminate(false)}
        />
      )}
      {edit && <EmployeeEditor open employee={e} onClose={() => setEdit(false)} />}
    </WorkforceShell>
  );
}
