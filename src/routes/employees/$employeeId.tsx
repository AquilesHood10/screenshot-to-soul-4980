import { createFileRoute } from "@tanstack/react-router";
import { EmployeeProfile } from "@/features/workforce/profile";
import { profileOptions, summaryOptions } from "@/features/workforce/queries";
import { pageHead } from "@/features/workforce/metadata";
import { AccessError } from "@/features/workforce/access-error";
export const Route = createFileRoute("/employees/$employeeId")({
  head: () =>
    pageHead(
      "Employee profile",
      "Employee details and preserved employment history in WorkForce HQ.",
    ),
  loader: async ({ context, params }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(profileOptions(true, params.employeeId)),
      context.queryClient.ensureQueryData(summaryOptions(true)),
    ]);
  },
  component: Profile,
});
function Profile() {
  const { employeeId } = Route.useParams();
  return <EmployeeProfile demo={true} id={employeeId} />;
}
