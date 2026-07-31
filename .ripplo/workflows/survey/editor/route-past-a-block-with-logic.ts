import {
  actor,
  arbitrary,
  button,
  click,
  combobox,
  created,
  ephemeral,
  exact,
  fill,
  goto,
  gt,
  heading,
  inside,
  listbox,
  not,
  option,
  region,
  required,
  select,
  status,
  surface,
  text,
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

const firstBlock = region(exact("Block 1"));
const secondBlock = region(exact("Block 2"));
const headlineField = textbox(exact("Question*"));

export const routePastABlockWithLogic = workflow("Route respondents past a block with logic", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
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
  const selectedSurvey = select(surveys, { id: survey.id });
  const followUpHeadline = arbitrary(surveys.firstQuestionHeadline);
  const branchAnswer = arbitrary(responses.answer);
  const questionField = textbox(survey.firstQuestionHeadline);
  const followUpField = textbox(followUpHeadline);
  const firstRule = inside(firstBlock, region(exact("Logic rule 1")));
  const conditionField = inside(firstRule, combobox("Condition field"));
  const conditionOperator = inside(firstRule, combobox("Condition operator"));
  const actionTarget = inside(firstRule, combobox("Action target"));
  const actionTargetOptions = surface(listbox("Action target"), { overlay: true });
  const conditionValue = inside(firstRule, textbox("Condition value"));

  return {
    given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys/${survey.id}/edit`.expect(
        visible(firstBlock),
        visible(button("Add Block")),
        visible(button("Save")),
        visible(inside(firstBlock, button("Add logic")))
      ),
      click(button("Add Block")).expect(visible(button("Free text"))),
      click(button("Free text")).expect(
        not(visible(button("Free text"))),
        visible(secondBlock),
        visible(headlineField),
        not(value(headlineField, followUpHeadline))
      ),
      fill(headlineField, followUpHeadline).expect(value(headlineField, followUpHeadline)),
      click(inside(firstBlock, button("Add logic"))).expect(
        visible(firstRule),
        visible(conditionField),
        visible(conditionOperator),
        visible(conditionValue),
        visible(actionTarget)
      ),
      fill(conditionValue, branchAnswer).expect(value(conditionValue, branchAnswer)),
      click(actionTarget).expect(
        visible(actionTargetOptions),
        visible(inside(actionTargetOptions, option(survey.endingHeadline)))
      ),
      click(inside(actionTargetOptions, option(survey.endingHeadline))).expect(
        not(visible(actionTargetOptions)),
        visible(button("Save")),
        text(actionTarget, survey.endingHeadline)
      ),
      click(button("Save")).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/edit`,
        ephemeral(visible(status("Changes saved.")).wait("slow")),
        updated(selectedSurvey, {
          blockCount: transform(({ after, before }) => gt(after, before)),
          logicRuleCount: transform(({ after, before }) => gt(after, before)),
          questionCount: transform(({ after, before }) => gt(after, before)),
        })
      ),
      goto`/s/${survey.id}`.expect(visible(questionField), not(value(questionField, branchAnswer))),
      fill(questionField, branchAnswer).expect(value(questionField, branchAnswer), visible(button("Next"))),
      click(button("Next")).expect(
        visible(heading(survey.endingHeadline)),
        not(visible(followUpField)),
        not(visible(button("Next"))),
        created(responses, { answer: branchAnswer, finished: true, surveyId: survey.id })
      ),
    ],
  };
});
