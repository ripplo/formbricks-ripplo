import {
  actor,
  and,
  button,
  checked,
  click,
  ephemeral,
  equals,
  exact,
  goto,
  group,
  inside,
  not,
  required,
  select,
  status,
  switchControl,
  textbox,
  transform,
  updated,
  url,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, surveys, users, workspaces } from "../../../state";

const welcomeCard = group("Welcome card");
const welcomeCardSwitch = inside(welcomeCard, switchControl("Welcome card"));
const welcomeCardHeadlineField = inside(welcomeCard, textbox(exact("Note*")));

export const enableWelcomeCardOfDraftSurvey = workflow("Enable the welcome card of a draft survey", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    status: "draft",
    welcomeCardEnabled: false,
    workspaceId: workspace.id,
  });
  const selectedSurvey = select(surveys, { id: survey.id });

  return {
    given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys/${survey.id}/edit`.expect(
        visible(welcomeCardSwitch),
        not(checked(welcomeCardSwitch)),
        not(visible(welcomeCardHeadlineField)),
        visible(button("Save as draft"))
      ),
      click(welcomeCardSwitch).expect(checked(welcomeCardSwitch), visible(welcomeCardHeadlineField)),
      click(button("Save as draft")).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/edit`,
        ephemeral(visible(status("Changes saved.")).wait("slow")),
        updated(selectedSurvey, {
          welcomeCardEnabled: transform(({ after, before }) =>
            and(equals(after, exact(true)), not(equals(after, before)))
          ),
        })
      ),
    ],
  };
});
