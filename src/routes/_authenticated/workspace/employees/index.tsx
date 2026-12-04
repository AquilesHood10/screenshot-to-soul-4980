import { createFileRoute } from "@tanstack/react-router";
import { Directory } from "@/features/workforce/directory";
import { employeesOptions, summaryOptions } from "@/features/workforce/queries";
import { defaultFilters } from "@/features/workforce/model";
import { pageHead } from "@/features/workforce/metadata";
import { AccessError } from "@/features/workforce/access-error";
export const Route = createFileRoute("/_authenticated/workspace/employees/")({
  head: () =>
    pageHead(
      "Employee directory",
      "Hitachi Energy workforce management — employee directory and employee insights.",
    ),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(summaryOptions(false));
    await context.queryClient.ensureQueryData(employeesOptions(false, defaultFilters));
  },
  errorComponent: AccessError,
  component: () => <Directory demo={false} />,
});
