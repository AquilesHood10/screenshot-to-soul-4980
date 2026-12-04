import { createFileRoute, redirect } from "@tanstack/react-router";

// The overview dashboard now lives at "/"; keep the older published address working.
export const Route = createFileRoute("/overview")({
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
});
