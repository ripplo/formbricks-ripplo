import {
  absent,
  actor,
  button,
  click,
  closed,
  created,
  dialog,
  goto,
  heading,
  hover,
  inside,
  not,
  option,
  required,
  s,
  surface,
  text,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, responseTags, responses, surveys, tags, users, workspaces } from "../../../state";

const responseDetailDialog = surface(dialog("Survey Response Details"), { overlay: true });

export const tagAResponse = workflow("Tag a response from the response detail modal", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    workspaceId: workspace.id,
  });
  const response = required(responses, { surveyId: survey.id, finished: true });
  const tag = required(tags, { workspaceId: workspace.id });

  const responseCopyButton = button(s`Copy ${response.id}`);
  const expandResponseButton = button("Expand response");
  const addTagButton = button("Add Tag");
  const tagPicker = surface(dialog("Add Tag"), { overlay: true });
  const tagOption = inside(tagPicker, option(tag.name));

  return {
    given: [
      viewport.desktop,
      organization,
      me,
      workspace,
      survey,
      response,
      tag,
      absent(responseTags, { responseId: response.id, tagId: tag.id }),
      closed(responses),
      actor.set(me),
    ],
    steps: [
      goto`/workspaces/${workspace.id}/surveys/${survey.id}/responses`.expect(
        visible(heading(survey.name)),
        visible(responseCopyButton)
      ),
      hover(responseCopyButton).expect(visible(expandResponseButton)),
      click(expandResponseButton).expect(visible(responseDetailDialog), visible(addTagButton)),
      click(addTagButton).expect(visible(tagPicker), visible(tagOption)),
      click(tagOption).expect(
        not(visible(tagPicker)),
        visible(inside(responseDetailDialog, button("Remove tag"))),
        created(responseTags, { responseId: response.id, tagId: tag.id })
      ),
    ],
  };
});
