import { clerkClient } from "@clerk/nextjs/server";
import AdminUsersManager, {
  type ActiveLabUserRow,
  type PendingInvitationRow,
} from "@/components/admin/AdminUsersManager";
import { getAdminLabOptions } from "@/lib/admin-content";
import { LAB_ADMIN_ROLE, requireAdminPageAccess } from "@/lib/clerk-auth";

function getPrimaryEmail(user: {
  primaryEmailAddressId: string | null;
  emailAddresses: Array<{ id: string; emailAddress: string }>;
}) {
  return (
    user.emailAddresses.find(
      (email) => email.id === user.primaryEmailAddressId
    )?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? "-"
  );
}

export default async function AdminUsersPage() {
  const session = await requireAdminPageAccess();
  const clerk = await clerkClient();
  const [labs, usersResult, invitationsResult] = await Promise.all([
    getAdminLabOptions(session),
    clerk.users.getUserList({ limit: 100 }),
    clerk.invitations.getInvitationList({ status: "pending", limit: 100 }),
  ]);

  const activeUsers: ActiveLabUserRow[] = usersResult.data
    .filter((user) => user.publicMetadata?.role === LAB_ADMIN_ROLE)
    .map((user) => ({
      id: user.id,
      email: getPrimaryEmail(user),
      labId:
        typeof user.publicMetadata?.lab_id === "string"
          ? user.publicMetadata.lab_id
          : null,
      labName:
        typeof user.publicMetadata?.lab_name === "string"
          ? user.publicMetadata.lab_name
          : null,
      createdAt: new Date(user.createdAt).toISOString(),
    }));

  const pendingInvitations: PendingInvitationRow[] = invitationsResult.data
    .filter((invitation) => invitation.publicMetadata?.role === LAB_ADMIN_ROLE)
    .map((invitation) => ({
      id: invitation.id,
      email: invitation.emailAddress,
      labId:
        typeof invitation.publicMetadata?.lab_id === "string"
          ? invitation.publicMetadata.lab_id
          : null,
      labName:
        typeof invitation.publicMetadata?.lab_name === "string"
          ? invitation.publicMetadata.lab_name
          : null,
      createdAt: new Date(invitation.createdAt).toISOString(),
    }));

  const reservedLabIds = new Set([...activeUsers, ...pendingInvitations].map(({ labId }) => labId));
  const inviteLabOptions = labs.map(({ value, label }) => ({
    value,
    label: `${label} (${value})`,
    disabled: reservedLabIds.has(value),
  }));

  return (
    <AdminUsersManager
      labs={inviteLabOptions}
      activeUsers={activeUsers}
      pendingInvitations={pendingInvitations}
    />
  );
}
