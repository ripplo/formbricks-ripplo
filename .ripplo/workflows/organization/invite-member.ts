import {
  absent,
  actor,
  arbitrary,
  button,
  click,
  closed,
  created,
  dialog,
  ephemeral,
  fill,
  goto,
  heading,
  inside,
  not,
  required,
  status,
  surface,
  textbox,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { invites, organizations, users } from "../../state";

const inviteMemberDialog = surface(dialog("Invite member"), { overlay: true });
const nameField = inside(inviteMemberDialog, textbox("Full name"));
const emailField = inside(inviteMemberDialog, textbox("Email"));
const inviteButton = inside(inviteMemberDialog, button("Invite"));

export const inviteMember = workflow("Invite a member to an organization", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const inviteeName = arbitrary(invites.name);
  const inviteeEmail = arbitrary(invites.email);

  return {
    given: [
      viewport.desktop,
      organization,
      me,
      absent(invites, { email: inviteeEmail, organizationId: organization.id }),
      closed(invites),
      actor.set(me),
    ],
    steps: [
      goto`/organizations/${organization.id}/settings/teams`.expect(
        visible(heading("Manage members")),
        visible(button("Invite member"))
      ),
      click(button("Invite member")).expect(
        visible(inviteMemberDialog),
        visible(nameField),
        visible(emailField),
        visible(inviteButton)
      ),
      fill(nameField, inviteeName).expect(value(nameField, inviteeName)),
      fill(emailField, inviteeEmail).expect(value(emailField, inviteeEmail)),
      click(inviteButton).expect(
        not(visible(inviteMemberDialog)),
        ephemeral(visible(status("Member invited successfully")).wait("slow")),
        created(invites, {
          email: inviteeEmail,
          invitedByUserId: me.id,
          name: inviteeName,
          organizationId: organization.id,
          role: "owner",
        })
      ),
    ],
  };
});
