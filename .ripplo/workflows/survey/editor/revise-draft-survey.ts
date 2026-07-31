import {
  actor,
  and,
  arbitrary,
  button,
  click,
  ephemeral,
  equals,
  exact,
  fill,
  goto,
  not,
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
  workflow,
} from "@ripplo/testing";
import { organizations, surveys, users, workspaces } from "../../../state";

const surveyNameField = textbox("Survey name");
const headlineField = textbox(exact("Question*"));

export const reviseDraftSurvey = workflow("Revise a draft survey in the editor", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    workspaceId: workspace.id,
    status: "draft",
  });
  const nextName = arbitrary(surveys.name);
  const nextHeadline = arbitrary(surveys.firstQuestionHeadline);
  const selectedSurvey = select(surveys, { id: survey.id });

  return {
    given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys/${survey.id}/edit`.expect(
        visible(button("Back")),
        visible(surveyNameField),
        value(surveyNameField, survey.name),
        not(value(surveyNameField, nextName)),
        visible(headlineField),
        not(value(headlineField, nextHeadline)),
        visible(button("Save as draft"))
      ),
      fill(surveyNameField, nextName).expect(value(surveyNameField, nextName)),
      fill(headlineField, nextHeadline).expect(value(headlineField, nextHeadline)),
      click(button("Save as draft")).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/edit`,
        ephemeral(visible(status("Changes saved.")).wait("slow")),
        updated(selectedSurvey, {
          firstQuestionHeadline: transform(({ after, before }) =>
            and(equals(after, nextHeadline), not(equals(after, before)))
          ),
          name: transform(({ after, before }) => and(equals(after, nextName), not(equals(after, before)))),
        })
      ),
    ],
  };
});
