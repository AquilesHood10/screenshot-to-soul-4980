import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Search, ShieldAlert, ShieldCheck, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { WorkforceShell, PageHeading } from "./shell";
import { adminUsersOptions, summaryOptions } from "./queries";
import { assignUserRole, revokeUserRole, reviewAccessRequest, type AdminUserRow } from "./users.functions";
import { appRoles, canAdmin, formatDate, roleLabels, type AppRole } from "./model";

const statusStyle: Record<AdminUserRow["status"], string> = {
  Active: "bg-success/15 text-success",
  "Pending request": "bg-warning/15 text-warning",
  "No role": "bg-muted text-muted-foreground",
  Unverified: "bg-muted text-muted-foreground",
  Terminated: "bg-destructive/15 text-destructive",
};

const actionLabels: Record<string, string> = {
  role_assigned: "Role assigned",
  role_changed: "Role changed",
  role_revoked: "Role revoked",
  request_approved: "Request approved",
  request_rejected: "Request rejected",
};

export function UserAdmin() {
  const queryClient = useQueryClient();
  const { data: summary } = useSuspenseQuery(summaryOptions(false));
  const { data } = useSuspenseQuery(adminUsersOptions());
  const assignFn = useServerFn(assignUserRole);
  const revokeFn = useServerFn(revokeUserRole);
  const reviewFn = useServerFn(reviewAccessRequest);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [draftRoles, setDraftRoles] = useState<Record<string, AppRole>>({});
  const [requestRoles, setRequestRoles] = useState<Record<string, AppRole>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-users"] }),
      queryClient.invalidateQueries({ queryKey: ["summary", false] }),
    ]);
  };

  const pendingRequests = data.requests.filter((r) => r.status === "pending");
  const activeRoleCount = data.users.filter((u) => u.role && !u.terminated).length;
  const terminatedCount = data.users.filter((u) => u.terminated).length;

  const filteredUsers = data.users.filter((u) => {
    if (search.trim() && !u.email.toLowerCase().includes(search.trim().toLowerCase())) return false;
    if (roleFilter === "none" && u.role !== null) return false;
    if (roleFilter !== "all" && roleFilter !== "none" && u.role !== roleFilter) return false;
    if (statusFilter !== "all" && u.status !== statusFilter) return false;
    return true;
  });

  async function handleAssign(user: AdminUserRow) {
    const nextRole = draftRoles[user.id] ?? user.role ?? "viewer";
    setBusyId(user.id);
    try {
      await assignFn({ data: { userId: user.id, role: nextRole } });
      await refresh();
      toast.success(`Assigned ${roleLabels[nextRole]} role to ${user.email}.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update role.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRevoke(user: AdminUserRow) {
    setBusyId(user.id);
    try {
      await revokeFn({ data: user.id });
      await refresh();
      toast.success(`Revoked workforce access for ${user.email}.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not revoke role.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleReview(requestId: string, decision: "approved" | "rejected") {
    const role = requestRoles[requestId] ?? "viewer";
    setBusyId(requestId);
    try {
      await reviewFn({
        data: decision === "approved" ? { requestId, decision, role } : { requestId, decision },
      });
      await refresh();
      toast.success(
        decision === "approved"
          ? `Access request approved with ${roleLabels[role]} role.`
          : "Access request rejected.",
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not process request.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <WorkforceShell demo={false} section="users" email={summary.email} isAdmin={canAdmin(summary.roles)}>
      <main className="px-5 sm:px-9 py-7 flex-1 max-w-[1440px] w-full">
        <PageHeading
          eyebrow="USER ADMINISTRATION"
          title="Users & access control"
          description="Manage application roles, review pending access requests, and audit permission changes."
        />

        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
          <div className="bg-card border border-border rounded-lg p-5">
            <div className="text-xs text-muted-foreground">Registered accounts</div>
            <div className="text-3xl font-semibold mt-2">{data.users.length}</div>
          </div>
          <div className="bg-card border border-border rounded-lg p-5">
            <div className="text-xs text-muted-foreground">Authorized users</div>
            <div className="text-3xl font-semibold mt-2 text-success">{activeRoleCount}</div>
          </div>
          <div className="bg-card border border-border rounded-lg p-5">
            <div className="text-xs text-muted-foreground">Pending requests</div>
            <div className="text-3xl font-semibold mt-2 text-warning">{pendingRequests.length}</div>
          </div>
          <div className="bg-card border border-border rounded-lg p-5">
            <div className="text-xs text-muted-foreground">Terminated accounts</div>
            <div className="text-3xl font-semibold mt-2 text-destructive">{terminatedCount}</div>
          </div>
        </section>

        <section className="bg-card border border-border rounded-lg mb-7 overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Pending access requests</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                New registrations never receive permissions automatically.
              </p>
            </div>
            <span className="text-xs text-muted-foreground">{pendingRequests.length} pending</span>
          </div>
          {pendingRequests.length === 0 ? (
            <div className="px-5 py-8 text-sm text-muted-foreground text-center">
              No pending access requests.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="employee-table w-full text-left">
                <thead>
                  <tr>
                    <th>EMAIL</th>
                    <th>REQUESTED</th>
                    <th>NOTE</th>
                    <th>ASSIGN ROLE</th>
                    <th className="text-right">DECISION</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingRequests.map((req) => (
                    <tr key={req.id}>
                      <td className="font-medium">{req.email}</td>
                      <td className="text-muted-foreground">{formatDate(req.created_at)}</td>
                      <td className="text-muted-foreground max-w-xs truncate">{req.note || "—"}</td>
                      <td>
                        <select
                          aria-label={`Role for ${req.email}`}
                          className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                          value={requestRoles[req.id] ?? "viewer"}
                          onChange={(e) =>
                            setRequestRoles((prev) => ({ ...prev, [req.id]: e.target.value as AppRole }))
                          }
                        >
                          {appRoles.map((r) => (
                            <option key={r} value={r}>
                              {roleLabels[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            size="sm"
                            disabled={busyId === req.id}
                            onClick={() => handleReview(req.id, "approved")}
                          >
                            <UserCheck size={14} /> Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyId === req.id}
                            onClick={() => handleReview(req.id, "rejected")}
                          >
                            <UserX size={14} /> Reject
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-card border border-border rounded-lg mb-7 overflow-hidden">
          <div className="p-4 border-b border-border flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by email address..."
                className="pl-9 h-9"
              />
            </div>
            <select
              aria-label="Filter by role"
              className="h-9 rounded-md border border-input bg-background px-3 text-xs"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="all">All roles</option>
              {appRoles.map((r) => (
                <option key={r} value={r}>
                  {roleLabels[r]}
                </option>
              ))}
              <option value="none">No role</option>
            </select>
            <select
              aria-label="Filter by status"
              className="h-9 rounded-md border border-input bg-background px-3 text-xs"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="Active">Active</option>
              <option value="Pending request">Pending request</option>
              <option value="No role">No role</option>
              <option value="Unverified">Unverified</option>
              <option value="Terminated">Terminated</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="employee-table w-full text-left">
              <thead>
                <tr>
                  <th>EMAIL</th>
                  <th>ASSIGNED ROLE</th>
                  <th>ACCOUNT STATUS</th>
                  <th>REGISTERED</th>
                  <th className="text-right">PERMISSIONS</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-8 text-muted-foreground">
                      No matching user accounts.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => {
                    const selectedRole = draftRoles[user.id] ?? user.role ?? "viewer";
                    const isSelf = user.id === data.currentUserId;
                    return (
                      <tr key={user.id}>
                        <td className="font-medium">
                          {user.email}
                          {isSelf && (
                            <span className="ml-2 text-[10px] text-muted-foreground">(You)</span>
                          )}
                        </td>
                        <td>{user.role ? roleLabels[user.role] : "—"}</td>
                        <td>
                          <span className={`status-pill ${statusStyle[user.status]}`}>
                            {user.status}
                          </span>
                        </td>
                        <td className="text-muted-foreground">{formatDate(user.createdAt)}</td>
                        <td className="text-right">
                          {user.terminated ? (
                            <span className="inline-flex items-center gap-1 text-xs text-destructive">
                              <ShieldAlert size={13} /> Access blocked
                            </span>
                          ) : (
                            <div className="inline-flex items-center gap-2">
                              <select
                                aria-label={`Select role for ${user.email}`}
                                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                                value={selectedRole}
                                onChange={(e) =>
                                  setDraftRoles((prev) => ({
                                    ...prev,
                                    [user.id]: e.target.value as AppRole,
                                  }))
                                }
                              >
                                {appRoles.map((r) => (
                                  <option key={r} value={r}>
                                    {roleLabels[r]}
                                  </option>
                                ))}
                              </select>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={busyId === user.id || selectedRole === user.role}
                                onClick={() => handleAssign(user)}
                              >
                                {user.role ? "Update" : "Assign"}
                              </Button>
                              {user.role && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="text-destructive hover:text-destructive"
                                  disabled={busyId === user.id}
                                  onClick={() => handleRevoke(user)}
                                >
                                  Revoke
                                </Button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-card border border-border rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <ShieldCheck size={15} className="text-primary" /> Role & access audit log
            </h2>
            <span className="text-xs text-muted-foreground">{data.auditLog.length} recent entries</span>
          </div>
          {data.auditLog.length === 0 ? (
            <div className="px-5 py-8 text-sm text-muted-foreground text-center">
              No role changes recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="employee-table w-full text-left">
                <thead>
                  <tr>
                    <th>DATE</th>
                    <th>ACTION</th>
                    <th>USER</th>
                    <th>ROLE CHANGE</th>
                    <th>ADMINISTRATOR</th>
                  </tr>
                </thead>
                <tbody>
                  {data.auditLog.map((entry) => (
                    <tr key={entry.id}>
                      <td className="text-muted-foreground whitespace-nowrap">
                        {formatDate(entry.created_at)}
                      </td>
                      <td className="font-medium">{actionLabels[entry.action] ?? entry.action}</td>
                      <td>{entry.target_email}</td>
                      <td className="text-muted-foreground">
                        {entry.previous_role ? roleLabels[entry.previous_role] : "None"} →{" "}
                        {entry.new_role ? roleLabels[entry.new_role] : "None"}
                      </td>
                      <td className="text-muted-foreground">{entry.actor_email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </WorkforceShell>
  );
}