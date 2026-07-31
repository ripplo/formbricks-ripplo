import {
  actor,
  and,
  arbitrary,
  branch,
  button,
  click,
  closed,
  count,
  disabled,
  enabled,
  ephemeral,
  equals,
  exact,
  fill,
  goto,
  gt,
  heading,
  inside,
  link,
  not,
  optional,
  region,
  required,
  select,
  status,
  textbox,
  transform,
  updated,
  url,
  value,
  viewport,
  visible,
  when,
  workflow,
} from "@ripplo/testing";
import { organizations, surveys, users, workspaces } from "../../state";

const workspaceNameCard = region("Workspace Name");
const workspaceNameField = inside(workspaceNameCard, textbox("What is your workspace called?"));
const updateButton = inside(workspaceNameCard, button("Update"));

export const renameWorkspace = workflow("Rename a workspace", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const existingSurvey = optional(surveys, { slug: null, workspaceId: workspace.id });
  const nextName = arbitrary(workspaces.name);
  const selectedWorkspace = select(workspaces, { id: workspace.id });
  const workspaceSurveys = select(surveys, { workspaceId: workspace.id });

  return {
    given: [viewport.desktop, organization, me, workspace, existingSurvey, closed(surveys), actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys`.expect(
        visible(link("Settings")),
        when(
          branch("the workspace already has surveys")
            .if(gt(count(workspaceSurveys), exact(0)))
            .expect(visible(heading("Surveys"))),
          branch("the workspace has no surveys yet").expect(
            visible(heading("You are all set! Time to create your first survey"))
          )
        )
      ),
      click(link("Settings")).expect(
        url.path.is`/workspaces/${workspace.id}/settings/workspace/general`,
        visible(heading("Workspace Settings")),
        visible(workspaceNameField),
        value(workspaceNameField, workspace.name),
        not(value(workspaceNameField, nextName)),
        visible(updateButton),
        disabled(updateButton)
      ),
      fill(workspaceNameField, nextName).expect(value(workspaceNameField, nextName), enabled(updateButton)),
      click(updateButton).expect(
        disabled(updateButton),
        ephemeral(visible(status("Workspace name updated successfully")).wait("slow")),
        updated(selectedWorkspace, {
          name: transform(({ after, before }) => and(equals(after, nextName), not(equals(after, before)))),
        })
      ),
    ],
  };
});
