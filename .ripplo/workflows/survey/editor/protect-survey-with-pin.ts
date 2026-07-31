import {
  actor,
  and,
  button,
  checked,
  click,
  ephemeral,
  equals,
  exact,
  fill,
  goto,
  not,
  required,
  select,
  status,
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
import { organizations, surveys, users, workspaces } from "../../../state";

const protectWithPinSwitch = switchControl("Protect survey with a PIN");
const pinInput = textbox("Add PIN");

export const protectSurveyWithPin = workflow("Protect a draft survey with a PIN", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    pin: null,
    status: "draft",
    type: "link",
    workspaceId: workspace.id,
  });
  const selectedSurvey = select(surveys, { id: survey.id });
  const nextPin = "5678";

  return {
    given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys/${survey.id}/edit`.expect(
        visible(button("Settings")),
        visible(button("Save as draft"))
      ),
      click(button("Settings")).expect(
        visible(protectWithPinSwitch),
        not(checked(protectWithPinSwitch)),
        not(visible(pinInput))
      ),
      click(protectWithPinSwitch).expect(checked(protectWithPinSwitch), visible(pinInput)),
      fill(pinInput, nextPin).expect(value(pinInput, nextPin)),
      click(button("Save as draft")).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/edit`,
        ephemeral(visible(status("Changes saved.")).wait("slow")),
        updated(selectedSurvey, {
          pin: transform(({ after, before }) =>
            and(equals(after, exact(nextPin)), not(equals(after, before)))
          ),
        })
      ),
    ],
  };
});
