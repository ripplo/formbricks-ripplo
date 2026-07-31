import {
  actor,
  arbitrary,
  button,
  click,
  created,
  exact,
  fill,
  goto,
  heading,
  inside,
  not,
  region,
  required,
  surface,
  textbox,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, responses, surveys, workspaces } from "../../state";

export const answerLinkSurvey = workflow("Answer a published link survey", () => {
  const organization = required(organizations, {});
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    questionCount: exact(1),
    pin: null,
    singleUseEnabled: false,
    status: "inProgress",
    type: "link",
    welcomeCardEnabled: false,
    workspaceId: workspace.id,
  });
  const answerText = arbitrary(responses.answer);
  const questionCard = surface(region("Survey question"));
  const answerField = inside(questionCard, textbox(survey.firstQuestionHeadline));
  const nextButton = inside(questionCard, button("Next"));

  return {
    given: [viewport.desktop, organization, workspace, survey, actor.anonymous],
    steps: [
      goto`/s/${survey.id}`.expect(
        visible(questionCard),
        visible(answerField),
        not(value(answerField, answerText))
      ),
      fill(answerField, answerText).expect(value(answerField, answerText), visible(nextButton)),
      click(nextButton).expect(
        visible(heading(survey.endingHeadline)),
        not(visible(questionCard)),
        created(responses, { answer: answerText, finished: true, surveyId: survey.id })
      ),
    ],
  };
});
