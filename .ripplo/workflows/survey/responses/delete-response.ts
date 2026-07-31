import {
  actor,
  button,
  cell,
  click,
  closed,
  deleted,
  dialog,
  goto,
  heading,
  hover,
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
import { organizations, responseTags, responses, surveys, tags, users, workspaces } from "../../../state";

const responseDetailDialog = surface(dialog("Survey Response Details"), { overlay: true });
const deleteResponseDialog = surface(dialog("Delete Response"), { overlay: true });

export const deleteResponse = workflow("Delete a response", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    workspaceId: workspace.id,
  });
  const response = required(responses, { surveyId: survey.id, finished: true });
  const tag = required(tags, { workspaceId: workspace.id });
  const taggedResponse = required(responseTags, { responseId: response.id, tagId: tag.id });

  const responseCopyButton = button(s`Copy ${response.id}`);
  const expandResponseButton = button("Expand response");

  return {
    given: [
      viewport.desktop,
      organization,
      me,
      workspace,
      survey,
      response,
      tag,
      taggedResponse,
      closed(responses),
      actor.set(me),
    ],
    steps: [
      goto`/workspaces/${workspace.id}/surveys/${survey.id}/responses`.expect(
        visible(heading(survey.name)),
        visible(responseCopyButton)
      ),
      hover(responseCopyButton).expect(visible(expandResponseButton)),
      click(expandResponseButton).expect(
        visible(responseDetailDialog),
        visible(inside(responseDetailDialog, button("Delete response")))
      ),
      click(inside(responseDetailDialog, button("Delete response"))).expect(
        visible(deleteResponseDialog),
        visible(inside(deleteResponseDialog, button("Cancel"))),
        visible(inside(deleteResponseDialog, button("Delete")))
      ),
      click(inside(deleteResponseDialog, button("Delete"))).expect(
        not(visible(deleteResponseDialog)),
        not(visible(responseDetailDialog)),
        not(visible(responseCopyButton)),
        visible(cell("No results")),
        deleted(select(responseTags, { responseId: response.id })),
        deleted(select(responses, { id: response.id }))
      ),
    ],
  };
});
