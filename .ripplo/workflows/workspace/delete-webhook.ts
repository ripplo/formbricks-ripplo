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
import { organizations, users, webhooks, workspaces } from "../../state";

const deleteWebhookDialog = surface(dialog("Delete Webhook"), { overlay: true });

export const deleteWebhook = workflow("Delete a webhook", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const webhook = required(webhooks, { workspaceId: workspace.id });
  const webhookDetailDialog = surface(dialog(webhook.name), { overlay: true });

  return {
    given: [viewport.desktop, organization, me, workspace, webhook, closed(webhooks), actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/settings/workspace/integrations/webhooks`.expect(
        visible(heading("Webhooks")),
        visible(button(s`Open webhook ${webhook.name}`))
      ),
      click(button(s`Open webhook ${webhook.name}`)).expect(
        visible(webhookDetailDialog),
        visible(inside(webhookDetailDialog, button("Settings")))
      ),
      click(inside(webhookDetailDialog, button("Settings"))).expect(
        visible(inside(webhookDetailDialog, button("Delete")))
      ),
      click(inside(webhookDetailDialog, button("Delete"))).expect(
        visible(deleteWebhookDialog),
        visible(inside(deleteWebhookDialog, button("Cancel"))),
        visible(inside(deleteWebhookDialog, button("Delete")))
      ),
      click(inside(deleteWebhookDialog, button("Delete"))).expect(
        not(visible(deleteWebhookDialog)),
        not(visible(webhookDetailDialog)),
        not(visible(button(s`Open webhook ${webhook.name}`))),
        deleted(select(webhooks, { id: webhook.id }))
      ),
    ],
  };
});
