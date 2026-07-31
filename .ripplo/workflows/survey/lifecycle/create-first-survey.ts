import {
  absent,
  actor,
  button,
  click,
  created,
  exact,
  goto,
  heading,
  not,
  required,
  textbox,
  url,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, surveyAlerts, surveys, users, workspaces } from "../../../state";

export const createFirstSurvey = workflow("Create the first survey in an empty workspace", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const createdSurvey = created(surveys, {
    firstQuestionHeadline: exact("What would you like to know?"),
    endingHeadline: exact("Thank you!"),
    name: exact("Start from scratch"),
    questionCount: exact(1),
    responseLimit: null,
    pin: null,
    singleUseEnabled: false,
    firstQuestionRequired: true,
    slug: null,
    status: "draft",
    type: "link",
    displayOption: "displayOnce",
    welcomeCardEnabled: false,
    workspaceId: workspace.id,
  });

  return {
    given: [
      viewport.desktop,
      organization,
      me,
      workspace,
      absent(surveys, { workspaceId: workspace.id }),
      actor.set(me),
    ],
    steps: [
      goto`/workspaces/${workspace.id}/surveys`.expect(
        visible(heading("You are all set! Time to create your first survey")),
        visible(button("Start from scratch"))
      ),
      click(button("Start from scratch")).expect(
        not(visible(button("Start from scratch"))),
        visible(heading("Start from scratch")),
        visible(button("Create survey"))
      ),
      click(button("Create survey")).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${createdSurvey.id}/edit`,
        visible(textbox("Survey name")),
        value(textbox("Survey name"), createdSurvey.name),
        created(surveyAlerts, { enabled: true, surveyId: createdSurvey.id, userId: me.id }),
        createdSurvey
      ),
    ],
  };
});
