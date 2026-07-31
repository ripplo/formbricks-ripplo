import {
  actor,
  and,
  arbitrary,
  button,
  click,
  disabled,
  enabled,
  equals,
  fill,
  goto,
  heading,
  inside,
  not,
  region,
  required,
  select,
  textbox,
  transform,
  updated,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, users } from "../../state";

const personalInformationCard = region("Personal information");
const nameField = inside(personalInformationCard, textbox("Full name"));
const updateButton = inside(personalInformationCard, button("Update"));

export const updateProfileName = workflow("Update the signed-in user's display name", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id });
  const nextName = arbitrary(users.name);
  const selectedMe = select(users, { id: me.id });

  return {
    given: [viewport.desktop, organization, me, actor.set(me)],
    steps: [
      goto`/account/settings/profile`.expect(
        visible(heading("Profile")),
        visible(personalInformationCard),
        visible(nameField),
        value(nameField, me.name),
        not(value(nameField, nextName)),
        visible(updateButton),
        disabled(updateButton)
      ),
      fill(nameField, nextName).expect(value(nameField, nextName), enabled(updateButton)),
      click(updateButton).expect(
        disabled(updateButton),
        updated(selectedMe, {
          name: transform(({ after, before }) => and(equals(after, nextName), not(equals(after, before)))),
        })
      ),
    ],
  };
});
