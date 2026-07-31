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
  not,
  radio,
  required,
  select,
  status,
  transform,
  updated,
  url,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, surveys, users, workspaces } from "../../../state";

const recontactToggle = button("Toggle visibility and recontact options");
const displayOnceRadio = radio("Show only once");
const displaySomeRadio = radio("Show a limited number of times");

export const changeSurveyRecontactDisplayOption = workflow(
  "Change how often a draft survey is shown to a respondent",
  () => {
    const organization = required(organizations, {});
    const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
    const workspace = required(workspaces, { organizationId: organization.id });
    const survey = required(surveys, {
      slug: null,
      displayOption: "displayOnce",
      status: "draft",
      type: "app",
      workspaceId: workspace.id,
    });
    const selectedSurvey = select(surveys, { id: survey.id });

    return {
      given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
      steps: [
        goto`/workspaces/${workspace.id}/surveys/${survey.id}/edit`.expect(
          visible(button("Settings")),
          visible(button("Save as draft"))
        ),
        click(button("Settings")).expect(visible(recontactToggle)),
        click(recontactToggle).expect(
          visible(displayOnceRadio),
          checked(displayOnceRadio),
          not(checked(displaySomeRadio))
        ),
        click(displaySomeRadio).expect(checked(displaySomeRadio), not(checked(displayOnceRadio))),
        click(button("Save as draft")).expect(
          url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/edit`,
          ephemeral(visible(status("Changes saved.")).wait("slow")),
          updated(selectedSurvey, {
            displayOption: transform(({ after, before }) =>
              and(equals(after, exact("displaySome")), not(equals(after, before)))
            ),
          })
        ),
      ],
    };
  }
);
