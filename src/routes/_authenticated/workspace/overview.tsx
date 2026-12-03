import { createFileRoute } from "@tanstack/react-router";
import { Overview } from "@/features/workforce/overview";
import { employeesOptions, summaryOptions } from "@/features/workforce/queries";
import { defaultFilters } from "@/features/workforce/model";
import { pageHead } from "@/features/workforce/metadata";
import { AccessError } from "@/features/workforce/access-error";
export const Route = createFileRoute("/_authenticated/workspace/overview")({
  head: () =>
    pageHead(
      "Workforce overview",
      "Hitachi Energy workforce management — workforce overview and employee insights.",
    ),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(summaryOptions(false));
  },
  errorComponent: AccessError,
  component: () => <Overview demo={false} section="overview" />,
});
