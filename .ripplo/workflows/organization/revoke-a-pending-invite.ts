import {
  actor,
  button,
  click,
  closed,
  deleted,
  dialog,
  goto,
  heading,
  inside,
  not,
  required,
  s,
  select,
  surface,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { invites, organizations, users } from "../../state";

export const revokeAPendingInvite = workflow("Revoke a pending invite", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const invite = required(invites, { organizationId: organization.id, invitedByUserId: me.id });

  const revokeInviteTrigger = button(s`Delete ${invite.name} from your organization`);
  const revokeInviteDialog = surface(dialog(s`Delete ${invite.name} from your organization`), {
    overlay: true,
  });

  return {
    given: [viewport.desktop, organization, me, invite, closed(invites), actor.set(me)],
    steps: [
      goto`/organizations/${organization.id}/settings/teams`.expect(
        visible(heading("Manage members")),
        visible(revokeInviteTrigger)
      ),
      click(revokeInviteTrigger).expect(
        visible(revokeInviteDialog),
        visible(inside(revokeInviteDialog, button("Cancel"))),
        visible(inside(revokeInviteDialog, button("Delete")))
      ),
      click(inside(revokeInviteDialog, button("Delete"))).expect(
        not(visible(revokeInviteDialog)),
        not(visible(revokeInviteTrigger)),
        deleted(select(invites, { id: invite.id }))
      ),
    ],
  };
});
