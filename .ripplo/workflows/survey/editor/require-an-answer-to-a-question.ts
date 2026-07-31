import {
  actor,
  and,
  arbitrary,
  button,
  checked,
  click,
  created,
  dialog,
  equals,
  exact,
  fill,
  goto,
  heading,
  inside,
  not,
  region,
  required,
  select,
  surface,
  switchControl,
  textbox,
  transform,
  updated,
  url,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, responses, surveys, users, workspaces } from "../../../state";

const requiredSwitch = switchControl("Required");
const questionCard = surface(region("Survey question"));

export const requireAnAnswerToAQuestion = workflow("Require an answer to a question", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    questionCount: exact(1),
    firstQuestionRequired: false,
    pin: null,
    singleUseEnabled: false,
    status: "draft",
    type: "link",
    welcomeCardEnabled: false,
    workspaceId: workspace.id,
  });
  const selectedSurvey = select(surveys, { id: survey.id });
  const answerText = arbitrary(responses.answer);
  const answerField = textbox(survey.firstQuestionHeadline);

  return {
    given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys/${survey.id}/edit`.expect(
        visible(requiredSwitch),
        visible(button("Publish"))
      ),
      click(requiredSwitch).expect(checked(requiredSwitch)),
      click(button("Publish")).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/summary`,
        url.query.is({ success: "true" }),
        visible(dialog("Share survey")),
        updated(selectedSurvey, {
          firstQuestionRequired: transform(({ after, before }) =>
            and(equals(after, exact(true)), not(equals(after, before)))
          ),
          status: transform(({ after, before }) =>
            and(equals(after, exact("inProgress")), not(equals(after, before)))
          ),
        })
      ),
      goto`/s/${survey.id}`.expect(
        visible(questionCard),
        visible(inside(questionCard, answerField)),
        not(value(inside(questionCard, answerField), answerText)),
        visible(inside(questionCard, button("Next")))
      ),
      click(inside(questionCard, button("Next"))).expect(not(visible(heading(survey.endingHeadline)))),
      fill(inside(questionCard, answerField), answerText).expect(
        value(inside(questionCard, answerField), answerText)
      ),
      click(inside(questionCard, button("Next"))).expect(
        visible(heading(survey.endingHeadline)),
        not(visible(questionCard)),
        created(responses, { answer: answerText, finished: true, surveyId: survey.id })
      ),
    ],
  };
});
