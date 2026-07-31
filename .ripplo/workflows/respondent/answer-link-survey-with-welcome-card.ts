import {
  actor,
  and,
  arbitrary,
  button,
  click,
  created,
  equals,
  exact,
  fill,
  goto,
  heading,
  not,
  required,
  select,
  textbox,
  transform,
  updated,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, responses, surveys, workspaces } from "../../state";

export const answerLinkSurveyWithWelcomeCard = workflow(
  "Answer a link survey that opens with a welcome card",
  () => {
    const organization = required(organizations, {});
    const workspace = required(workspaces, { organizationId: organization.id });
    const survey = required(surveys, {
      slug: null,
      questionCount: exact(1),
      pin: null,
      singleUseEnabled: false,
      status: "inProgress",
      type: "link",
      welcomeCardEnabled: true,
      workspaceId: workspace.id,
    });
    const answerText = arbitrary(responses.answer);
    const answerField = textbox(survey.firstQuestionHeadline);
    const response = created(responses, { answer: exact(""), finished: false, surveyId: survey.id });

    return {
      given: [viewport.desktop, organization, workspace, survey, actor.anonymous],
      steps: [
        goto`/s/${survey.id}`.expect(
          visible(heading(exact("Welcome!"))),
          visible(button(exact("Next"))),
          not(visible(answerField))
        ),
        click(button(exact("Next"))).expect(
          not(visible(heading(exact("Welcome!")))),
          visible(answerField),
          not(value(answerField, answerText)),
          response
        ),
        fill(answerField, answerText).expect(value(answerField, answerText)),
        click(button(exact("Next"))).expect(
          visible(heading(survey.endingHeadline)),
          not(visible(button(exact("Next")))),
          updated(select(responses, { id: response.id }), {
            answer: transform(({ after, before }) =>
              and(equals(after, answerText), not(equals(after, before)))
            ),
            finished: transform(({ after, before }) =>
              and(equals(after, exact(true)), not(equals(after, before)))
            ),
          })
        ),
      ],
    };
  }
);
