import { createFileRoute, redirect } from "@tanstack/react-router";

// The overview dashboard now lives at "/workspace"; keep the older address working.
export const Route = createFileRoute("/_authenticated/workspace/overview")({
  beforeLoad: () => {
    throw redirect({ to: "/workspace", replace: true });
  },
});
