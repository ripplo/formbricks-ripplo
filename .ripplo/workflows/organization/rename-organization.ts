import {
  actor,
  and,
  arbitrary,
  button,
  click,
  disabled,
  enabled,
  ephemeral,
  equals,
  fill,
  goto,
  heading,
  inside,
  not,
  region,
  required,
  select,
  status,
  textbox,
  transform,
  updated,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, users } from "../../state";

const organizationNameCard = region("Organization Name");
const organizationNameField = inside(organizationNameCard, textbox("Organization Name"));
const updateButton = inside(organizationNameCard, button("Update"));

export const renameOrganization = workflow("Rename an organization", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const nextName = arbitrary(organizations.name);
  const selectedOrganization = select(organizations, { id: organization.id });

  return {
    given: [viewport.desktop, organization, me, actor.set(me)],
    steps: [
      goto`/organizations/${organization.id}/settings/general`.expect(
        visible(heading("Organization Settings")),
        visible(organizationNameField),
        value(organizationNameField, organization.name),
        not(value(organizationNameField, nextName)),
        visible(updateButton),
        disabled(updateButton)
      ),
      fill(organizationNameField, nextName).expect(
        value(organizationNameField, nextName),
        enabled(updateButton)
      ),
      click(updateButton).expect(
        disabled(updateButton),
        ephemeral(visible(status("Organization name updated successfully")).wait("slow")),
        updated(selectedOrganization, {
          name: transform(({ after, before }) => and(equals(after, nextName), not(equals(after, before)))),
        })
      ),
    ],
  };
});
