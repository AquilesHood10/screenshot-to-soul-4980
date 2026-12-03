import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { pageHead } from "@/features/workforce/metadata";
export const Route = createFileRoute("/reset-password")({
  head: () =>
    pageHead("Reset password", "Set a new password for your WorkForce HQ management account."),
  component: ResetPassword,
});
function ResetPassword() {
  const [recovery, setRecovery] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    setRecovery(params.get("type") === "recovery");
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
    });
    return () => subscription.unsubscribe();
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password !== f.get("confirm")) {
      setMessage("Passwords do not match.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setMessage(error ? error.message : "Your password has been updated.");
    setBusy(false);
  }
  return (
    <main className="min-h-dvh flex items-center justify-center px-6">
      <section className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold mb-6">Set a new password</h1>
        {recovery ? (
          <form onSubmit={submit} className="space-y-5">
            <label className="field">
              New password
              <input
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </label>
            <label className="field">
              Confirm password
              <input
                name="confirm"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
              />
            </label>
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? "Saving…" : "Update password"}
            </Button>
          </form>
        ) : (
          <p className="text-sm text-muted-foreground">
            Open the password recovery link from your email to reset your password.
          </p>
        )}
        {message && (
          <p role="status" className="text-sm mt-5">
            {message}
          </p>
        )}
        <Button asChild variant="link" className="mt-5">
          <Link to="/auth">Back to sign in</Link>
        </Button>
      </section>
    </main>
  );
}
