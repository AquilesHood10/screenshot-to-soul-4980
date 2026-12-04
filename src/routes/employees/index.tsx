import { createFileRoute } from "@tanstack/react-router";
import { Directory } from "@/features/workforce/directory";
import { employeesOptions, summaryOptions } from "@/features/workforce/queries";
import { defaultFilters } from "@/features/workforce/model";
import { pageHead } from "@/features/workforce/metadata";
export const Route = createFileRoute("/employees/")({
  head: () =>
    pageHead(
      "Employee directory",
      "Hitachi Energy workforce management — employee directory and employee insights.",
    ),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(summaryOptions(true));
    await context.queryClient.ensureQueryData(employeesOptions(true, defaultFilters));
  },

  component: () => <Directory demo={true} />,
});
