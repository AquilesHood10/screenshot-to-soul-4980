import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { format, parseISO } from "date-fns";
import { CalendarIcon, UserMinus, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { terminateEmployee } from "./workforce.functions";
import { terminationSchema, terminationDateError, localToday, type Employee } from "./model";
export function TerminationForm({
  employee,
  processedBy,
  onClose,
}: {
  employee: Employee;
  processedBy: string;
  onClose: () => void;
}) {
  const [date, setDate] = useState<Date>();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [error, setError] = useState("");
  const queryClient = useQueryClient();
  const terminate = useServerFn(terminateEmployee);
  const mutation = useMutation({
    mutationFn: terminate,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["employee"] }),
        queryClient.invalidateQueries({ queryKey: ["employees"] }),
        queryClient.invalidateQueries({ queryKey: ["summary"] }),
        queryClient.invalidateQueries({ queryKey: ["termination-report"] }),
      ]);
      toast.success("Employee termination recorded");
      onClose();
    },
    onError: (e) => setError(e.message),
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const terminationDate = date ? format(date, "yyyy-MM-dd") : "";
    const validationError = terminationDateError(terminationDate, employee.hire_date, localToday());
    if (validationError) {
      setError(validationError);
      return;
    }
    const input = terminationSchema.safeParse({
      employeeId: employee.id,
      terminationDate,
      reason: fields.get("reason") ?? "",
      notes: fields.get("notes") ?? "",
    });
    if (!input.success) {
      setError(input.error.issues[0]?.message ?? "Please review the termination information.");
      return;
    }
    setError("");
    mutation.mutate({ data: input.data });
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !mutation.isPending) onClose();
      }}
    >
      <DialogContent className="max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogTitle className="flex items-center gap-2">
          <UserMinus size={18} className="text-destructive" />
          Terminate employee
        </DialogTitle>
        <DialogDescription>
          {employee.first_name} {employee.last_name} · {employee.employee_id}
        </DialogDescription>
        <form onSubmit={submit} className="space-y-5">
          <div className="border-l-2 border-destructive pl-4 text-sm">
            <p>Employment status will change to Terminated.</p>
            <p className="text-xs text-muted-foreground mt-2">
              Employee records and history will be retained. New shift assignments will be blocked,
              and any matching verified account will lose workforce access.
            </p>
          </div>
          <div className="field">
            <label id="termination-date-label">
              Termination date <span className="text-destructive">*</span>
            </label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  type="button"
                  aria-labelledby="termination-date-label"
                  className="justify-start font-normal"
                >
                  <CalendarIcon />
                  {date ? format(date, "MMM d, yyyy") : "Select date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 pointer-events-auto" align="start">
                <Calendar
                  mode="single"
                  selected={date}
                  onSelect={(value) => {
                    setDate(value);
                    if (value) setCalendarOpen(false);
                  }}
                  defaultMonth={parseISO(localToday())}
                  disabled={[
                    { before: parseISO(employee.hire_date) },
                    { after: parseISO(localToday()) },
                  ]}
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
          <label className="field">
            Termination reason <span className="text-[10px]">Optional</span>
            <input name="reason" maxLength={500} />
          </label>
          <label className="field">
            Termination notes <span className="text-[10px]">Optional</span>
            <textarea
              name="notes"
              rows={3}
              maxLength={4000}
              className="border border-input bg-card rounded-md p-3 text-foreground text-sm resize-y"
            />
          </label>
          <div className="text-xs text-muted-foreground">
            <span>Processed by</span>
            <p className="text-foreground mt-1 break-all">{processedBy}</p>
          </div>
          <p className="text-[11px] text-muted-foreground flex items-center gap-2">
            <ShieldCheck size={13} />
            Confidential · Administrators and HR only
          </p>
          {error && (
            <p role="alert" className="text-destructive text-sm">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-4 border-t border-border">
            <Button variant="outline" type="button" disabled={mutation.isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button variant="destructive" type="submit" disabled={mutation.isPending}>
              <UserMinus />
              {mutation.isPending ? "Recording…" : "Confirm termination"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
