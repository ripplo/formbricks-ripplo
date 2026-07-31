import {
  actor,
  button,
  click,
  closed,
  deleted,
  dialog,
  exact,
  goto,
  heading,
  inside,
  not,
  region,
  required,
  role,
  select,
  surface,
  testId,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { apiKeys, organizations, users } from "../../state";

const apiKeyRow = testId("api-key-row");
const deleteButton = inside(apiKeyRow, role("button"));
const deleteApiKeyDialog = surface(dialog("Delete API Key"), { overlay: true });

export const deleteApiKey = workflow("Delete an API key", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const apiKey = required(apiKeys, { organizationId: organization.id });

  return {
    given: [viewport.desktop, organization, me, apiKey, closed(apiKeys), actor.set(me)],
    steps: [
      goto`/organizations/${organization.id}/settings/api-keys`.expect(
        visible(inside(region("API Keys"), heading("API Keys"))),
        visible(apiKeyRow),
        visible(deleteButton)
      ),
      click(deleteButton).expect(
        visible(deleteApiKeyDialog),
        visible(inside(deleteApiKeyDialog, button(exact("Cancel")))),
        visible(inside(deleteApiKeyDialog, button(exact("Delete"))))
      ),
      click(inside(deleteApiKeyDialog, button(exact("Delete")))).expect(
        not(visible(deleteApiKeyDialog)),
        not(visible(apiKeyRow)),
        deleted(select(apiKeys, { id: apiKey.id }))
      ),
    ],
  };
});
