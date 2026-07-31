import {
  actor,
  button,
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
  role,
  s,
  select,
  surface,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, responseTags, responses, surveys, tags, users, workspaces } from "../../../state";

const responseDetailDialog = surface(dialog("Survey Response Details"), { overlay: true });

export const removeResponseTag = workflow("Remove a tag from a response", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    workspaceId: workspace.id,
  });
  const response = required(responses, { surveyId: survey.id });
  const tag = required(tags, { workspaceId: workspace.id });
  const taggedResponse = required(responseTags, { responseId: response.id, tagId: tag.id });

  const responseCopyButton = button(s`Copy ${response.id}`);
  const expandResponseButton = button("Expand response");
  const removeTagButton = inside(responseDetailDialog, button("Remove tag"));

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
      closed(responseTags),
      actor.set(me),
    ],
    steps: [
      goto`/workspaces/${workspace.id}/surveys/${survey.id}/responses`.expect(
        visible(heading(survey.name)),
        visible(responseCopyButton)
      ),
      hover(responseCopyButton).expect(visible(expandResponseButton)),
      click(expandResponseButton).expect(visible(responseDetailDialog), visible(removeTagButton)),
      click(removeTagButton).expect(
        not(visible(removeTagButton)),
        deleted(select(responseTags, { id: taggedResponse.id }))
      ),
    ],
  };
});
