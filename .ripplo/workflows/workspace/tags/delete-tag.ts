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
  role,
  s,
  select,
  surface,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, responseTags, responses, surveys, tags, users, workspaces } from "../../../state";

export const deleteTag = workflow("Delete a tag", () => {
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

  const tagResponseTags = select(responseTags, { tagId: tag.id });
  const deleteTagDialog = surface(dialog(s`Delete ${tag.name}`), { overlay: true });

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
      closed(tags),
      actor.set(me),
    ],
    steps: [
      goto`/workspaces/${workspace.id}/settings/workspace/tags`.expect(
        visible(heading("Manage Tags")),
        visible(button("Delete"))
      ),
      click(button("Delete")).expect(
        visible(deleteTagDialog),
        visible(inside(deleteTagDialog, button("Cancel"))),
        visible(inside(deleteTagDialog, button("Delete")))
      ),
      click(inside(deleteTagDialog, button("Delete"))).expect(
        not(visible(deleteTagDialog)),
        not(visible(button("Delete"))),
        deleted(tagResponseTags),
        deleted(select(tags, { id: tag.id }))
      ),
    ],
  };
});
