import {
  actor,
  and,
  branch,
  button,
  click,
  closed,
  created,
  deleted,
  dialog,
  equals,
  exists,
  goto,
  heading,
  inside,
  not,
  option,
  optional,
  required,
  s,
  select,
  surface,
  transform,
  updated,
  viewport,
  visible,
  when,
  workflow,
} from "@ripplo/testing";
import { organizations, responseTags, responses, surveys, tags, users, workspaces } from "../../../state";

export const mergeTags = workflow("Merge one tag into another", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    workspaceId: workspace.id,
  });
  const response = required(responses, { surveyId: survey.id });
  const mergedTag = required(tags, { workspaceId: workspace.id });
  const keptTag = required(tags, { workspaceId: workspace.id });
  const mergeButton = button(s`Merge ${mergedTag.name}`);
  const mergeTargetPanel = surface(dialog(s`Merge ${mergedTag.name} into`), { overlay: true });
  const mergedResponseTag = required(responseTags, { responseId: response.id, tagId: mergedTag.id });
  const conflictResponseTag = optional(responseTags, { responseId: response.id, tagId: keptTag.id });

  return {
    given: [
      viewport.desktop,
      organization,
      me,
      workspace,
      survey,
      response,
      mergedTag,
      keptTag,
      mergedResponseTag,
      conflictResponseTag,
      closed(tags),
      closed(responseTags),
      actor.set(me),
    ],
    steps: [
      goto`/workspaces/${workspace.id}/settings/workspace/tags`.expect(
        visible(heading("Manage Tags")),
        visible(mergeButton)
      ),
      click(mergeButton).expect(
        visible(mergeTargetPanel),
        visible(inside(mergeTargetPanel, option(keptTag.name)))
      ),
      click(inside(mergeTargetPanel, option(keptTag.name))).expect(
        not(visible(mergeTargetPanel)),
        deleted(select(tags, { id: mergedTag.id })),
        when(
          branch("the response already carries the target tag")
            .if(exists(conflictResponseTag))
            .expect(deleted(select(responseTags, { id: mergedResponseTag.id }))),
          branch("the response does not yet carry the target tag").expect(
            deleted(select(responseTags, { id: mergedResponseTag.id })),
            created(responseTags, { responseId: response.id, tagId: keptTag.id })
          )
        )
      ),
    ],
  };
});
