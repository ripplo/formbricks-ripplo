import {
  actor,
  branch,
  button,
  click,
  closed,
  deleted,
  dialog,
  disabled,
  enabled,
  exists,
  fill,
  goto,
  heading,
  inside,
  not,
  optional,
  required,
  role,
  select,
  surface,
  textbox,
  url,
  value,
  viewport,
  visible,
  when,
  workflow,
} from "@ripplo/testing";
import {
  organizations,
  responseTags,
  responses,
  surveys,
  tags,
  users,
  webhooks,
  workspaces,
} from "../../state";

const deleteWorkspaceDialog = surface(dialog("Delete Workspace"), { overlay: true });
const confirmationField = inside(deleteWorkspaceDialog, role("textbox"));
const dialogDeleteButton = inside(deleteWorkspaceDialog, button("Delete"));

export const deleteWorkspace = workflow("Delete a workspace", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const remainingWorkspace = required(workspaces, { organizationId: organization.id });
  const remainingSurvey = optional(surveys, { slug: null, workspaceId: remainingWorkspace.id });
  const survey = required(surveys, {
    slug: null,
    workspaceId: workspace.id,
  });
  const response = required(responses, { surveyId: survey.id });
  const tag = required(tags, { workspaceId: workspace.id });
  const taggedResponse = required(responseTags, { responseId: response.id, tagId: tag.id });
  const webhook = required(webhooks, { workspaceId: workspace.id });

  const workspaceSurveys = select(surveys, { workspaceId: workspace.id });
  const workspaceResponses = select(responses, (candidate) =>
    exists(select(workspaceSurveys, { id: candidate.surveyId }))
  );
  const workspaceResponseTags = select(responseTags, (candidate) =>
    exists(select(workspaceResponses, { id: candidate.responseId }))
  );
  const workspaceTags = select(tags, { workspaceId: workspace.id });
  const workspaceWebhooks = select(webhooks, { workspaceId: workspace.id });

  return {
    given: [
      viewport.desktop,
      organization,
      me,
      workspace,
      remainingWorkspace,
      survey,
      response,
      tag,
      taggedResponse,
      webhook,
      remainingSurvey,
      closed(surveys),
      actor.set(me),
    ],
    steps: [
      goto`/workspaces/${workspace.id}/settings/workspace/general`.expect(
        visible(heading("Workspace Settings")),
        visible(button("Delete"))
      ),
      click(button("Delete")).expect(
        visible(deleteWorkspaceDialog),
        visible(confirmationField),
        visible(dialogDeleteButton),
        not(value(confirmationField, workspace.name)),
        disabled(dialogDeleteButton)
      ),
      fill(confirmationField, workspace.name).expect(
        value(confirmationField, workspace.name),
        enabled(dialogDeleteButton)
      ),
      click(dialogDeleteButton).expect(
        not(visible(deleteWorkspaceDialog)),
        deleted(workspaceResponseTags),
        deleted(workspaceResponses),
        deleted(workspaceSurveys),
        deleted(workspaceTags),
        deleted(workspaceWebhooks),
        deleted(select(workspaces, { id: workspace.id })),
        when(
          branch("the remaining workspace already has surveys")
            .if(exists(remainingSurvey))
            .expect(url.path.is`/workspaces/${remainingWorkspace.id}/surveys`),
          branch("the remaining workspace has no surveys yet").expect(
            url.path.is`/organizations/${organization.id}/workspaces/new/survey`
          )
        )
      ),
    ],
  };
});
