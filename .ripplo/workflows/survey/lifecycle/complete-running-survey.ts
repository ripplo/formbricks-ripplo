import {
  actor,
  and,
  click,
  closed,
  combobox,
  equals,
  exact,
  goto,
  group,
  heading,
  inside,
  link,
  listbox,
  not,
  option,
  required,
  select,
  surface,
  text,
  transform,
  updated,
  url,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, surveys, users, workspaces } from "../../../state";

export const completeRunningSurvey = workflow("Complete a running survey", () => {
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
  const statusControl = combobox("Survey status");
  const statusOptions = surface(listbox("Survey status"), { overlay: true });

  return {
    given: [viewport.desktop, organization, me, workspace, survey, closed(surveys), actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys`.expect(
        visible(heading("Surveys")),
        visible(inside(group(survey.name), link(survey.name)))
      ),
      click(inside(group(survey.name), link(survey.name))).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/summary`,
        visible(statusControl),
        text(statusControl, "In Progress")
      ),
      click(statusControl).expect(
        visible(statusOptions),
        visible(inside(statusOptions, option("Paused"))),
        visible(inside(statusOptions, option("Completed")))
      ),
      click(inside(statusOptions, option("Completed"))).expect(
        not(visible(statusOptions)),
        text(statusControl, "Completed"),
        not(text(statusControl, "In Progress")),
        updated(selectedSurvey, {
          status: transform(({ after, before }) =>
            and(equals(after, exact("completed")), not(equals(after, before)))
          ),
        })
      ),
    ],
  };
});
