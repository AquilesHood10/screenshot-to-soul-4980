import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Save, UserPlus } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { departments, employeeSchema, type Employee, type EmployeeInput } from "./model";
import { saveEmployee } from "./workforce.functions";
export function EmployeeEditor({
  open,
  onClose,
  employee,
}: {
  open: boolean;
  onClose: () => void;
  employee?: Employee;
}) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveEmployee);
  const terminated = employee?.employment_status === "Terminated";
  const [error, setError] = useState("");
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["employees"] }),
        queryClient.invalidateQueries({ queryKey: ["summary"] }),
        queryClient.invalidateQueries({ queryKey: ["employee"] }),
      ]);
      toast.success(employee ? "Employee updated" : "Employee added");
      onClose();
    },
    onError: (e) => setError(e.message),
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    const result = employeeSchema.safeParse(fields);
    if (!result.success) {
      setError(result.error.issues[0]?.message ?? "Please review the employee details.");
      return;
    }
    mutation.mutate({ data: { ...(employee ? { id: employee.id } : {}), employee: result.data } });
  }
  const fields: { key: keyof EmployeeInput; label: string; type?: string }[] = [
    { key: "employee_id", label: "Employee ID" },
    { key: "first_name", label: "First name" },
    { key: "last_name", label: "Last name" },
    { key: "work_email", label: "Work email", type: "email" },
    { key: "job_title", label: "Job title" },
    { key: "supervisor", label: "Supervisor" },
    { key: "hire_date", label: "Hire date", type: "date" },
  ];
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v) onClose();
      }}
    >
      <DialogContent className="max-w-xl max-h-[90dvh] overflow-y-auto">
        <DialogTitle className="flex items-center gap-2">
          {employee ? <Save size={19} /> : <UserPlus size={19} />}{" "}
          {employee ? "Edit employee" : "Add employee"}
        </DialogTitle>
        <DialogDescription>
          {employee
            ? `${employee.first_name} ${employee.last_name} · ${employee.employee_id}`
            : "Employee information"}
        </DialogDescription>
        <form onSubmit={submit}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.map((f) => (
              <label className="field" key={f.key}>
                {f.label}
                <input
                  name={f.key}
                  type={f.type ?? "text"}
                  required={f.key !== "supervisor"}
                  readOnly={terminated && f.key === "work_email"}
                  defaultValue={employee?.[f.key] ?? ""}
                  maxLength={f.type ? undefined : 160}
                />
              </label>
            ))}
            <label className="field">
              Department
              <select name="department" defaultValue={employee?.department ?? "Engineering"}>
                {departments.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Employment status
              <select
                name="employment_status"
                defaultValue={employee?.employment_status ?? "Active"}
                disabled={terminated}
              >
                <option>Active</option>
                <option>Inactive</option>
                <option value="On leave">On Leave</option>
                {terminated && <option>Terminated</option>}
              </select>
            </label>
            {terminated && <input type="hidden" name="employment_status" value="Terminated" />}
            <label className="field">
              {terminated ? "Last shift assignment" : "Shift assignment"}
              <select
                name="shift_assignment"
                defaultValue={employee?.shift_assignment ?? "Day shift"}
                disabled={terminated}
              >
                <option>Day shift</option>
                <option>Evening shift</option>
                <option>Night shift</option>
              </select>
            </label>
            {terminated && (
              <input type="hidden" name="shift_assignment" value={employee.shift_assignment} />
            )}
          </div>
          {error && (
            <p role="alert" className="text-destructive text-sm mt-4">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              <Save />
              {mutation.isPending ? "Saving…" : employee ? "Save changes" : "Add employee"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
