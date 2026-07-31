import {
  absent,
  actor,
  arbitrary,
  button,
  checked,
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
  switchControl,
  textbox,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { actionClasses, organizations, users, workspaces } from "../../state";

const addActionDialog = surface(dialog("Track New User Action"), { overlay: true });

export const createNoCodeAction = workflow("Create a no-code user action", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const actionName = arbitrary(actionClasses.name);
  closed(actionClasses);
  absent(actionClasses, { name: actionName, workspaceId: workspace.id });
  const nameField = inside(addActionDialog, textbox("What did your user do?"));
  const cssSelectorSwitch = inside(addActionDialog, switchControl("CSS Selector"));
  const cssSelectorField = inside(addActionDialog, textbox("CSS Selector"));
  const cssSelector = ".download-button";

  return {
    given: [viewport.desktop, organization, me, workspace, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/settings/workspace/user-actions`.expect(
        visible(heading("User Actions")),
        visible(button("Add action"))
      ),
      click(button("Add action")).expect(
        visible(addActionDialog),
        visible(cssSelectorSwitch),
        not(checked(cssSelectorSwitch)),
        visible(nameField),
        not(value(nameField, actionName)),
        visible(inside(addActionDialog, button("Create action")))
      ),
      click(cssSelectorSwitch).expect(checked(cssSelectorSwitch), visible(cssSelectorField)),
      fill(cssSelectorField, cssSelector).expect(value(cssSelectorField, cssSelector)),
      fill(nameField, actionName).expect(value(nameField, actionName)),
      click(inside(addActionDialog, button("Create action"))).expect(
        not(visible(addActionDialog)),
        ephemeral(visible(status("Action created successfully")).wait("slow")),
        visible(button(actionName)),
        created(actionClasses, {
          name: actionName,
          noCodeBehavior: "click",
          type: "noCode",
          workspaceId: workspace.id,
        })
      ),
    ],
  };
});
