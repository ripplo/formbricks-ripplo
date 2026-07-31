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
import { organizations, users } from "../../state";

export const pruneMembers = workflow("Remove a member from the organization", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const member = required(users, { locale: "en-US", organizationId: organization.id, role: "member" });

  const removeMemberTrigger = button(s`Delete ${member.name} from your organization`);
  const removeMemberDialog = surface(dialog(s`Delete ${member.name} from your organization`), {
    overlay: true,
  });

  return {
    given: [viewport.desktop, organization, me, member, closed(users), actor.set(me)],
    steps: [
      goto`/organizations/${organization.id}/settings/teams`.expect(
        visible(heading("Manage members")),
        visible(removeMemberTrigger)
      ),
      click(removeMemberTrigger).expect(
        visible(removeMemberDialog),
        visible(inside(removeMemberDialog, button("Cancel"))),
        visible(inside(removeMemberDialog, button("Delete")))
      ),
      click(inside(removeMemberDialog, button("Delete"))).expect(
        not(visible(removeMemberDialog)),
        not(visible(removeMemberTrigger)),
        deleted(select(users, { id: member.id }))
      ),
    ],
  };
});
