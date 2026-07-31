import {
  actor,
  button,
  click,
  created,
  exact,
  goto,
  heading,
  inside,
  link,
  menu,
  menuitem,
  not,
  required,
  surface,
  textbox,
  url,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, surveyAlerts, surveys, users, workspaces } from "../../../state";

const newSurveyMenu = surface(menu("New Survey"), { overlay: true });

export const createAnotherSurvey = workflow(
  "Create another survey in a workspace that already has one",
  () => {
    const organization = required(organizations, {});
    const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
    const workspace = required(workspaces, { organizationId: organization.id });
    const existingSurvey = required(surveys, { slug: null, workspaceId: workspace.id });
    const newSurvey = created(surveys, {
      workspaceId: workspace.id,
      name: exact("Start from scratch"),
      status: "draft",
      type: "link",
      displayOption: "displayOnce",
      firstQuestionHeadline: exact("What would you like to know?"),
      endingHeadline: exact("Thank you!"),
      questionCount: exact(1),
      welcomeCardEnabled: false,
      responseLimit: null,
      pin: null,
      singleUseEnabled: false,
      firstQuestionRequired: true,
      slug: null,
    });

    return {
      given: [viewport.desktop, organization, me, workspace, existingSurvey, actor.set(me)],
      steps: [
        goto`/workspaces/${workspace.id}/surveys`.expect(
          visible(heading("Surveys")),
          visible(link(existingSurvey.name)),
          visible(button("New Survey"))
        ),
        click(button("New Survey")).expect(
          visible(newSurveyMenu),
          visible(inside(newSurveyMenu, menuitem("Create with AI"))),
          visible(inside(newSurveyMenu, menuitem("Choose a template"))),
          visible(inside(newSurveyMenu, menuitem("Start from scratch")))
        ),
        click(inside(newSurveyMenu, menuitem("Start from scratch"))).expect(
          not(visible(newSurveyMenu)),
          url.path.is`/workspaces/${workspace.id}/surveys/${newSurvey.id}/edit`,
          visible(textbox("Survey name")),
          value(textbox("Survey name"), newSurvey.name),
          created(surveyAlerts, { enabled: true, surveyId: newSurvey.id, userId: me.id }),
          newSurvey
        ),
      ],
    };
  }
);
