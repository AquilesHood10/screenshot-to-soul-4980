import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, type FormEvent } from "react";
import { Layers3, ArrowLeft, LogIn, ShieldCheck } from "lucide-react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { pageHead } from "@/features/workforce/metadata";
export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead(
      "Management sign in",
      "Secure management access to Hitachi Energy’s workforce directory.",
    ),
  component: Auth,
});
function Auth() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) navigate({ to: "/workspace" });
    });
    return () => {
      active = false;
    };
  }, [navigate]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    try {
      if (mode === "forgot") {
        const result = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (result.error) throw result.error;
        setMessage("Check your email for a password reset link.");
      } else if (mode === "signup") {
        const result = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/auth" },
        });
        if (result.error) throw result.error;
        setMessage(
          "Check your email to confirm your account. Your administrator must approve workforce access.",
        );
      } else {
        const result = await supabase.auth.signInWithPassword({ email, password });
        if (result.error) throw result.error;
        await navigate({ to: "/workspace" });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to sign in. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function social(provider: "google" | "lovable") {
    setBusy(true);
    setError("");
    try {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: window.location.origin + "/auth",
      });
      if (result.error) {
        setError(result.error.message);
        return;
      }
      if (!result.redirected) await navigate({ to: "/workspace" });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign-in failed.");
    } finally {
      setBusy(false);
    }
  }
  function switchMode(next: typeof mode) {
    setMode(next);
    setError("");
    setMessage("");
  }
  return (
    <main className="min-h-dvh flex flex-col bg-background">
      <header className="h-20 px-6 sm:px-10 flex items-center gap-3 border-b border-border bg-card">
        <span className="size-9 grid place-items-center bg-primary text-primary-foreground rounded-md">
          <Layers3 size={20} />
        </span>
        <span className="font-semibold text-lg">WorkForce HQ</span>
        <span className="hidden sm:inline text-[10px] text-muted-foreground border-l border-border pl-5 ml-3">
          HITACHI ENERGY
        </span>
      </header>
      <div className="w-full max-w-sm mx-auto px-6 py-12 sm:py-20">
        <Link to="/" className="flex items-center gap-2 text-xs text-muted-foreground mb-8">
          <ArrowLeft size={14} />
          Back to sample workspace
        </Link>
        <div className="text-[10px] text-primary font-semibold mb-3">SECURE WORKSPACE</div>
        <h1 className="text-3xl font-semibold">
          {mode === "forgot"
            ? "Reset your password"
            : mode === "signup"
              ? "Create an account"
              : "Welcome back"}
        </h1>
        <p className="text-sm text-muted-foreground mt-3 mb-8">
          {mode === "signup"
            ? "Management accounts require administrator approval."
            : mode === "forgot"
              ? "A reset link will be sent to your work email."
              : "Sign in to your workforce workspace."}
        </p>
        <form onSubmit={submit} className="space-y-5">
          <label className="field">
            Work email
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
            />
          </label>
          {mode !== "forgot" && (
            <label className="field">
              Password
              <input
                type="password"
                name="password"
                required
                minLength={8}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
              />
            </label>
          )}
          {mode === "login" && (
            <Button
              variant="link"
              size="sm"
              type="button"
              className="px-0 h-auto"
              onClick={() => switchMode("forgot")}
            >
              Forgot password?
            </Button>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="text-sm text-success">
              {message}
            </p>
          )}
          <Button className="w-full" disabled={busy} type="submit">
            <LogIn />
            {busy
              ? "Please wait…"
              : mode === "forgot"
                ? "Send reset link"
                : mode === "signup"
                  ? "Create account"
                  : "Sign in"}
          </Button>
        </form>
        {mode !== "forgot" && (
          <>
            <div className="flex items-center gap-3 my-6 text-[11px] text-muted-foreground">
              <span className="h-px bg-border grow" />
              or
              <span className="h-px bg-border grow" />
            </div>
            <div className="space-y-3">
              <Button
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={() => social("google")}
              >
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                Continue with Google
              </Button>
              <Button
                variant="outline"
                className="w-full"
                disabled={busy}
                onClick={() => social("lovable")}
              >
                <LovableMark />
                Continue with Lovable
              </Button>
            </div>
          </>
        )}
        <div className="mt-6 text-center">
          <Button
            variant="link"
            size="sm"
            onClick={() => switchMode(mode === "login" ? "signup" : "login")}
          >
            {mode === "login" ? "Need an account? Create account" : "Back to sign in"}
          </Button>
        </div>
        <p className="text-[11px] text-muted-foreground flex justify-center gap-2 items-center mt-10">
          <ShieldCheck size={14} />
          Internal use only · Access-controlled
        </p>
      </div>
    </main>
  );
}
