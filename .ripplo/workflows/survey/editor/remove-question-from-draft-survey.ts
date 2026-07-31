import {
  actor,
  button,
  click,
  ephemeral,
  equals,
  exact,
  goto,
  group,
  inside,
  lt,
  not,
  required,
  select,
  status,
  transform,
  updated,
  url,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, surveys, users, workspaces } from "../../../state";

export const removeQuestionFromDraftSurvey = workflow("Remove a question from a draft survey", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    questionCount: exact(2),
    firstQuestionRequired: true,
    workspaceId: workspace.id,
    status: "draft",
  });
  const selectedSurvey = select(surveys, { id: survey.id });

  const firstQuestionCard = group(survey.firstQuestionHeadline);
  const deleteQuestionButton = inside(firstQuestionCard, button("Delete question"));

  return {
    given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys/${survey.id}/edit`.expect(
        visible(firstQuestionCard),
        visible(deleteQuestionButton)
      ),
      click(deleteQuestionButton).expect(not(visible(firstQuestionCard)), visible(button("Save as draft"))),
      click(button("Save as draft")).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/edit`,
        ephemeral(visible(status("Changes saved.")).wait("slow")),
        updated(selectedSurvey, {
          firstQuestionHeadline: transform(({ after, before }) => not(equals(after, before))),
          questionCount: transform(({ after, before }) => lt(after, before)),
        })
      ),
    ],
  };
});
