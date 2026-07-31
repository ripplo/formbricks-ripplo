import {
  actor,
  and,
  button,
  click,
  ephemeral,
  equals,
  exact,
  fill,
  goto,
  inside,
  not,
  region,
  required,
  select,
  status,
  surface,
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
import { endingDetails, endingToggle } from "./ending-card-locators";

export const redirectRespondentsWhenTheyFinish = workflow("Redirect respondents when they finish", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    status: "inProgress",
    type: "link",
    workspaceId: workspace.id,
  });
  const selectedSurvey = select(surveys, { id: survey.id });
  const destination = "https://formbricks.com/docs";

  return {
    given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys/${survey.id}/edit`.expect(
        visible(endingToggle),
        not(visible(endingDetails)),
        visible(button("Save"))
      ),
      click(endingToggle).expect(
        visible(endingDetails),
        visible(inside(endingDetails, button("Ending card"))),
        visible(inside(endingDetails, button("Redirect to URL")))
      ),
      click(inside(endingDetails, button("Redirect to URL"))).expect(
        visible(inside(endingDetails, textbox("URL")))
      ),
      fill(inside(endingDetails, textbox("URL")), destination).expect(
        value(inside(endingDetails, textbox("URL")), destination)
      ),
      click(button("Save")).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/edit`,
        ephemeral(visible(status("Changes saved.")).wait("slow")),
        updated(selectedSurvey, {
          endingRedirectUrl: transform(({ after, before }) =>
            and(equals(after, exact(destination)), not(equals(after, before)))
          ),
        })
      ),
    ],
  };
});
