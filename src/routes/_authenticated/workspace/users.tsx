import { createFileRoute } from "@tanstack/react-router";
import { UserAdmin } from "@/features/workforce/user-admin";
import { adminUsersOptions, summaryOptions } from "@/features/workforce/queries";
import { pageHead } from "@/features/workforce/metadata";
import { AccessError } from "@/features/workforce/access-error";

export const Route = createFileRoute("/_authenticated/workspace/users")({
  head: () =>
    pageHead(
      "User administration",
      "Manage WorkForce HQ user roles, access requests, and permission audit history.",
    ),
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(summaryOptions(false));
    await context.queryClient.ensureQueryData(adminUsersOptions());
  },
  errorComponent: AccessError,
  component: UserAdmin,
});