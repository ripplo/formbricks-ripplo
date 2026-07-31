import {
  actor,
  arbitrary,
  button,
  click,
  ephemeral,
  exact,
  fill,
  goto,
  gt,
  menuitem,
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

const addQuestionMenu = button("Add question to block");
const freeTextOption = menuitem("Free text");
const headlineField = textbox(exact("Question*"));

export const addQuestionToDraftSurvey = workflow("Add a question to a draft survey", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    questionCount: exact(2),
    workspaceId: workspace.id,
    status: "draft",
  });
  const selectedSurvey = select(surveys, { id: survey.id });
  const newQuestionHeadline = arbitrary(surveys.firstQuestionHeadline);

  return {
    given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys/${survey.id}/edit`.expect(
        visible(addQuestionMenu),
        visible(headlineField)
      ),
      click(addQuestionMenu).expect(visible(freeTextOption)),
      click(freeTextOption).expect(not(visible(freeTextOption)), visible(button("Save as draft"))),
      fill(headlineField, newQuestionHeadline).expect(value(headlineField, newQuestionHeadline)),
      click(button("Save as draft")).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/edit`,
        ephemeral(visible(status("Changes saved.")).wait("slow")),
        updated(selectedSurvey, {
          questionCount: transform(({ after, before }) => gt(after, before)),
        })
      ),
    ],
  };
});
