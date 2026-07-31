import {
  actor,
  arbitrary,
  button,
  click,
  closed,
  created,
  dialog,
  fill,
  goto,
  heading,
  inside,
  menu,
  not,
  required,
  role,
  s,
  surface,
  textbox,
  url,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, users, workspaces } from "../../state";

const createWorkspaceDialog = surface(dialog("Create workspace"), { overlay: true });
const nameField = inside(createWorkspaceDialog, textbox("Workspace Name"));
const createButton = inside(createWorkspaceDialog, button("Create workspace"));

export const createWorkspace = workflow("Create a workspace", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const workspaceSwitcherTrigger = button(s`${workspace.name} Workspace`);
  const workspaceSwitcherMenu = surface(menu("Workspace switcher"), { overlay: true });
  const newWorkspaceName = arbitrary(workspaces.name);
  const newWorkspace = created(workspaces, {
    name: newWorkspaceName,
    organizationId: organization.id,
    brandColor: "1e40af",
  });

  return {
    given: [viewport.desktop, organization, me, workspace, closed(workspaces), actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys`.expect(visible(workspaceSwitcherTrigger)),
      click(workspaceSwitcherTrigger).expect(
        visible(workspaceSwitcherMenu),
        visible(inside(workspaceSwitcherMenu, role("menuitemcheckbox", "Add new workspace")))
      ),
      click(inside(workspaceSwitcherMenu, role("menuitemcheckbox", "Add new workspace"))).expect(
        not(visible(workspaceSwitcherMenu)),
        visible(createWorkspaceDialog),
        visible(nameField),
        not(value(nameField, newWorkspaceName)),
        visible(createButton)
      ),
      fill(nameField, newWorkspaceName).expect(value(nameField, newWorkspaceName)),
      click(createButton).expect(
        not(visible(createWorkspaceDialog)),
        url.path.is`/workspaces/${newWorkspace.id}/surveys`,
        visible(heading("You are all set! Time to create your first survey")),
        newWorkspace
      ),
    ],
  };
});
