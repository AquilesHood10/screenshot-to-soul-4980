import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { myAccessRequestOptions } from "./queries";
import { submitAccessRequest } from "./users.functions";

export function AccessError({ error, reset }: ErrorComponentProps) {
  const queryClient = useQueryClient();
  const message =
    error instanceof Error
      ? error.message
      : "Your account is awaiting workforce access. Contact your administrator.";
  const isAwaitingAccess = message.toLowerCase().includes("awaiting workforce access");
  const { data: request, isLoading } = useQuery({
    ...myAccessRequestOptions(),
    enabled: isAwaitingAccess,
  });
  const submitFn = useServerFn(submitAccessRequest);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleRequest(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitFn({ data: { note } });
      setNote("");
      await queryClient.invalidateQueries({ queryKey: ["my-access-request"] });
      toast.success("Access request submitted for administrator review.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit access request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-dvh flex justify-center items-center p-6">
      <section className="max-w-md text-center">
        <ShieldCheck className="text-primary mx-auto size-10 mb-5" />
        <h1 className="text-2xl font-semibold">Workspace access</h1>
        <p className="mt-4 text-sm text-muted-foreground">{message}</p>

        {isAwaitingAccess && !isLoading && (
          <div className="mt-6 rounded-lg border border-border bg-card p-4 text-left">
            {request?.status === "pending" ? (
              <div className="text-sm">
                <p className="font-medium text-foreground">Access request pending</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Submitted for {request.email}. An administrator must approve your request before
                  permissions are granted.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRequest} className="space-y-3">
                <div className="text-xs font-medium text-foreground">
                  {request?.status === "rejected"
                    ? "Your previous request was declined. You may submit a new request:"
                    : "Request workspace access from an administrator:"}
                </div>
                <Input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={500}
                  placeholder="Optional note (department or role needed)"
                  aria-label="Access request note"
                />
                <Button type="submit" size="sm" className="w-full" disabled={submitting}>
                  {submitting ? "Submitting..." : "Request access"}
                </Button>
              </form>
            )}
          </div>
        )}

        <div className="flex justify-center gap-3 mt-6">
          <Button onClick={reset}>Try again</Button>
          <Button
            variant="outline"
            onClick={() => supabase.auth.signOut().then(() => window.location.assign("/auth"))}
          >
            Sign out
          </Button>
          <Button asChild variant="ghost">
            <Link to="/">Sample workspace</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
