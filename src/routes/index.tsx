import { createFileRoute } from "@tanstack/react-router";
import { Overview } from "@/features/workforce/overview";
import { summaryOptions } from "@/features/workforce/queries";
import { pageHead } from "@/features/workforce/metadata";
export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Workforce overview",
      "Hitachi Energy workforce management — workforce overview and employee insights.",
    ),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(summaryOptions(true));
  },

  component: () => <Overview demo={true} section="overview" />,
});
