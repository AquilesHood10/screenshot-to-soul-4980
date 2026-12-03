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
export const Route = createFileRoute("/reports")({
  head: () =>
    pageHead(
      "Workforce reports",
      "Hitachi Energy workforce management — workforce reports and employee insights.",
    ),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(summaryOptions(true)),
      context.queryClient.ensureQueryData(terminationReportOptions(true)),
      context.queryClient.ensureQueryData(
        employeesOptions(true, {
          ...defaultFilters,
          status: "Terminated",
          sort: "termination_date",
          ascending: false,
        }),
      ),
    ]);
  },

  component: () => <Overview demo={true} section="reports" />,
});
