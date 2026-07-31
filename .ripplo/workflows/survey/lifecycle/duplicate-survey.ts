import {
  actor,
  button,
  click,
  closed,
  created,
  exact,
  generated,
  goto,
  heading,
  inside,
  link,
  menu,
  menuitem,
  not,
  required,
  s,
  surface,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, surveys, users, workspaces } from "../../../state";

const surveyOptionsMenu = surface(menu("Open options"), { overlay: true });

export const duplicateSurvey = workflow("Duplicate a survey", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, { slug: null, workspaceId: workspace.id, pin: exact("4242") });
  const duplicatedSurvey = created(surveys, {
    firstQuestionHeadline: survey.firstQuestionHeadline,
    endingHeadline: survey.endingHeadline,
    name: generated(),
    questionCount: survey.questionCount,
    responseLimit: survey.responseLimit,
    pin: survey.pin,
    displayOption: survey.displayOption,
    singleUseEnabled: survey.singleUseEnabled,
    firstQuestionRequired: survey.firstQuestionRequired,
    slug: null,
    status: "draft",
    type: survey.type,
    welcomeCardEnabled: survey.welcomeCardEnabled,
    workspaceId: workspace.id,
  });

  return {
    given: [viewport.desktop, organization, me, workspace, survey, closed(surveys), actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys`.expect(
        visible(heading("Surveys")),
        visible(link(survey.name)),
        visible(button("Open options"))
      ),
      click(button("Open options")).expect(
        visible(surveyOptionsMenu),
        visible(inside(surveyOptionsMenu, menuitem("Duplicate")))
      ),
      click(inside(surveyOptionsMenu, menuitem("Duplicate"))).expect(
        not(visible(surveyOptionsMenu)),
        visible(link(s`${survey.name} (copy)`)),
        duplicatedSurvey
      ),
    ],
  };
});
