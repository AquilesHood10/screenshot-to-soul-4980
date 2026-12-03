import { createFileRoute } from "@tanstack/react-router";
import { Overview } from "@/features/workforce/overview";
import {
  employeesOptions,
  summaryOptions,
  terminationReportOptions,
} from "@/features/workforce/queries";
import { defaultFilters } from "@/features/workforce/model";
import { pageHead } from "@/features/workforce/metadata";
import { AccessError } from "@/features/workforce/access-error";
export const Route = createFileRoute("/_authenticated/workspace/reports")({
  head: () =>
    pageHead(
      "Workforce reports",
      "Hitachi Energy workforce management — workforce reports and employee insights.",
    ),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(summaryOptions(false)),
      context.queryClient.ensureQueryData(terminationReportOptions(false)),
      context.queryClient.ensureQueryData(
        employeesOptions(false, {
          ...defaultFilters,
          status: "Terminated",
          sort: "termination_date",
          ascending: false,
        }),
      ),
    ]);
  },
  errorComponent: AccessError,
  component: () => <Overview demo={false} section="reports" />,
});
