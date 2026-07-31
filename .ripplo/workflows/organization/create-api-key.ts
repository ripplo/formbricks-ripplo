import {
  actor,
  arbitrary,
  button,
  click,
  closed,
  created,
  dialog,
  disabled,
  enabled,
  ephemeral,
  fill,
  goto,
  heading,
  inside,
  menu,
  menuitem,
  not,
  region,
  required,
  status,
  surface,
  testId,
  textbox,
  url,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { apiKeys, organizations, users, workspaces } from "../../state";

const addApiKeyDialog = surface(dialog("Add API Key"), { overlay: true });
const apiKeyLabelField = inside(addApiKeyDialog, textbox("e.g. GitHub, PostHog, Slack"));
const submitButton = inside(addApiKeyDialog, button("Add API Key"));

export const createApiKey = workflow("Create an organization API key", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const newLabel = arbitrary(apiKeys.label);

  const permissionLevelDropdown = surface(menu("read"), { overlay: true });

  return {
    given: [viewport.desktop, organization, me, workspace, closed(workspaces), actor.set(me)],
    steps: [
      goto`/organizations/${organization.id}/settings/api-keys`.expect(
        visible(region("API Keys")),
        visible(inside(region("API Keys"), heading("API Keys"))),
        visible(button("Add API key"))
      ),
      click(button("Add API key")).expect(
        visible(addApiKeyDialog),
        visible(apiKeyLabelField),
        visible(inside(addApiKeyDialog, button("Add permission"))),
        visible(submitButton),
        not(visible(inside(addApiKeyDialog, button("read")))),
        not(visible(inside(addApiKeyDialog, button("write")))),
        not(value(apiKeyLabelField, newLabel)),
        disabled(submitButton)
      ),
      fill(apiKeyLabelField, newLabel).expect(value(apiKeyLabelField, newLabel)),
      click(inside(addApiKeyDialog, button("Add permission"))).expect(
        visible(inside(addApiKeyDialog, button(workspace.name))),
        visible(inside(addApiKeyDialog, button("read"))),
        enabled(submitButton)
      ),
      click(inside(addApiKeyDialog, button("read"))).expect(
        visible(permissionLevelDropdown),
        visible(inside(permissionLevelDropdown, menuitem("write")))
      ),
      click(inside(permissionLevelDropdown, menuitem("write"))).expect(
        not(visible(permissionLevelDropdown)),
        visible(inside(addApiKeyDialog, button("write"))),
        not(visible(inside(addApiKeyDialog, button("read")))),
        enabled(submitButton)
      ),
      click(submitButton).expect(
        not(visible(addApiKeyDialog)),
        visible(testId("copy-button")),
        ephemeral(visible(status("API key created")).wait("slow")),
        created(apiKeys, { label: newLabel, organizationId: organization.id })
      ),
    ],
  };
});
