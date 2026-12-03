import { Link, type ErrorComponentProps } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
export function AccessError({ error, reset }: ErrorComponentProps) {
  return (
    <main className="min-h-dvh flex justify-center items-center p-6">
      <section className="max-w-md text-center">
        <ShieldCheck className="text-primary mx-auto size-10 mb-5" />
        <h1 className="text-2xl font-semibold">Workspace access</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          {error instanceof Error
            ? error.message
            : "Your account is awaiting workforce access. Contact your administrator."}
        </p>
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
