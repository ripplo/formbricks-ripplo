import {
  actor,
  branch,
  button,
  click,
  closed,
  count,
  deleted,
  dialog,
  equals,
  exact,
  exists,
  goto,
  group,
  heading,
  inside,
  link,
  menu,
  menuitem,
  not,
  optional,
  required,
  select,
  surface,
  viewport,
  visible,
  when,
  workflow,
} from "@ripplo/testing";
import { organizations, responseTags, responses, surveys, tags, users, workspaces } from "../../../state";

const surveyOptionsMenu = surface(menu("Open options"), { overlay: true });
const deleteSurveyDialog = surface(dialog("Delete Survey"), { overlay: true });

export const deleteSurvey = workflow("Delete a survey and its responses", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    workspaceId: workspace.id,
  });
  const remainingSurvey = optional(surveys, { slug: null, workspaceId: workspace.id });
  const response = required(responses, { surveyId: survey.id });
  const tag = required(tags, { workspaceId: workspace.id });
  const taggedResponse = required(responseTags, { responseId: response.id, tagId: tag.id });

  const workspaceSurveys = select(surveys, { workspaceId: workspace.id });
  const surveyResponses = select(responses, { surveyId: survey.id });
  const surveyResponseTags = select(responseTags, (candidate) =>
    exists(select(surveyResponses, { id: candidate.responseId }))
  );

  const surveyCard = group(survey.name);
  const optionsTrigger = inside(surveyCard, button("Open options"));

  return {
    given: [
      viewport.desktop,
      organization,
      me,
      workspace,
      survey,
      remainingSurvey,
      response,
      tag,
      taggedResponse,
      closed(surveys),
      actor.set(me),
    ],
    steps: [
      goto`/workspaces/${workspace.id}/surveys`.expect(
        visible(heading("Surveys")),
        visible(surveyCard),
        visible(optionsTrigger)
      ),
      click(optionsTrigger).expect(
        visible(surveyOptionsMenu),
        visible(inside(surveyOptionsMenu, menuitem("Delete")))
      ),
      click(inside(surveyOptionsMenu, menuitem("Delete"))).expect(
        not(visible(surveyOptionsMenu)),
        visible(deleteSurveyDialog),
        visible(inside(deleteSurveyDialog, button("Cancel"))),
        visible(inside(deleteSurveyDialog, button("Delete")))
      ),
      click(inside(deleteSurveyDialog, button("Delete"))).expect(
        not(visible(deleteSurveyDialog)),
        not(visible(surveyCard)),
        deleted(surveyResponseTags),
        deleted(surveyResponses),
        deleted(select(surveys, { id: survey.id })),
        when(
          branch("other surveys remain in the workspace")
            .if(exists(remainingSurvey))
            .expect(visible(link(remainingSurvey.name))),
          branch("deleting the last survey in the workspace").expect(visible(button("Start from scratch")))
        )
      ),
    ],
  };
});
