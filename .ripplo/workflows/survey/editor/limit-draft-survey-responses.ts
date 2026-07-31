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
  role,
  select,
  status,
  switchControl,
  transform,
  updated,
  url,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, surveys, users, workspaces } from "../../../state";

const closeOnLimitSwitch = switchControl("Close survey on response limit");
const responseLimitInput = role("spinbutton", "Close survey on response limit");

export const limitDraftSurveyResponses = workflow(
  "Limit a draft survey to a fixed number of responses",
  () => {
    const organization = required(organizations, {});
    const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
    const workspace = required(workspaces, { organizationId: organization.id });
    const survey = required(surveys, {
      slug: null,
      responseLimit: null,
      status: "draft",
      type: "link",
      workspaceId: workspace.id,
    });
    const selectedSurvey = select(surveys, { id: survey.id });
    const nextLimit = exact(50);
    const nextLimitText = "50";

    return {
      given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
      steps: [
        goto`/workspaces/${workspace.id}/surveys/${survey.id}/edit`.expect(
          visible(button("Settings")),
          visible(button("Save as draft"))
        ),
        click(button("Settings")).expect(
          visible(closeOnLimitSwitch),
          not(checked(closeOnLimitSwitch)),
          not(visible(responseLimitInput))
        ),
        click(closeOnLimitSwitch).expect(checked(closeOnLimitSwitch), visible(responseLimitInput)),
        fill(responseLimitInput, nextLimitText).expect(value(responseLimitInput, nextLimitText)),
        click(button("Save as draft")).expect(
          url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/edit`,
          ephemeral(visible(status("Changes saved.")).wait("slow")),
          updated(selectedSurvey, {
            responseLimit: transform(({ after, before }) =>
              and(equals(after, nextLimit), not(equals(after, before)))
            ),
          })
        ),
      ],
    };
  }
);
