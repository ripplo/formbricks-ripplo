import {
  actor,
  and,
  button,
  click,
  dialog,
  ephemeral,
  equals,
  exact,
  goto,
  heading,
  link,
  not,
  required,
  select,
  transform,
  updated,
  url,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, surveys, users, workspaces } from "../../../state";

export const publishDraftSurvey = workflow("Publish a draft survey", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    workspaceId: workspace.id,
    status: "draft",
    type: "link",
  });
  const selectedSurvey = select(surveys, { id: survey.id });

  return {
    given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys`.expect(
        visible(heading("Surveys")),
        visible(link(survey.name))
      ),
      click(link(survey.name)).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/edit`,
        visible(button("Back")),
        visible(button("Save as draft")),
        visible(button("Publish"))
      ),
      click(button("Publish")).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/summary`,
        url.query.is({ success: "true" }),
        visible(dialog("Share survey")),
        updated(selectedSurvey, {
          status: transform(({ after, before }) =>
            and(equals(after, exact("inProgress")), not(equals(after, before)))
          ),
        })
      ),
    ],
  };
});
