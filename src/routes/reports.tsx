import { createFileRoute } from "@tanstack/react-router";
import { Overview } from "@/features/workforce/overview";
import { employeesOptions, summaryOptions } from "@/features/workforce/queries";
import { defaultFilters } from "@/features/workforce/model";
import { pageHead } from "@/features/workforce/metadata";
import { AccessError } from "@/features/workforce/access-error";
export const Route = createFileRoute("/reports")({
  head: () =>
    pageHead(
      "Workforce reports",
      "Hitachi Energy workforce management — workforce reports and employee insights.",
    ),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(summaryOptions(true));
  },

  component: () => <Overview demo={true} section="reports" />,
});
