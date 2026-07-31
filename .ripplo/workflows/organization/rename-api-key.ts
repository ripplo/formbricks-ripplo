import {
  actor,
  and,
  arbitrary,
  button,
  click,
  dialog,
  equals,
  fill,
  goto,
  heading,
  inside,
  not,
  region,
  required,
  s,
  select,
  surface,
  textbox,
  transform,
  updated,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { apiKeys, organizations, users } from "../../state";

export const renameApiKey = workflow("Rename an organization API key", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const apiKey = required(apiKeys, { organizationId: organization.id });
  const nextLabel = arbitrary(apiKeys.label);
  const keyRow = button(apiKey.label);
  const keyModal = surface(dialog(s`${apiKey.label}`), { overlay: true });
  const labelField = inside(keyModal, textbox("API Key Label"));

  return {
    given: [viewport.desktop, organization, me, apiKey, actor.set(me)],
    steps: [
      goto`/organizations/${organization.id}/settings/api-keys`.expect(
        visible(inside(region("API Keys"), heading("API Keys"))),
        visible(keyRow)
      ),
      click(keyRow).expect(
        visible(keyModal),
        visible(labelField),
        value(labelField, apiKey.label),
        not(value(labelField, nextLabel)),
        visible(inside(keyModal, button("Update")))
      ),
      fill(labelField, nextLabel).expect(value(labelField, nextLabel)),
      click(inside(keyModal, button("Update"))).expect(
        not(visible(keyModal)),
        not(visible(keyRow)),
        visible(button(nextLabel)),
        updated(select(apiKeys, { id: apiKey.id }), {
          label: transform(({ after, before }) => and(equals(after, nextLabel), not(equals(after, before)))),
        })
      ),
    ],
  };
});
