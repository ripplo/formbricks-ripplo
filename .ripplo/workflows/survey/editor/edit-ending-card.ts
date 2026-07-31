import {
  actor,
  and,
  arbitrary,
  button,
  click,
  ephemeral,
  equals,
  exact,
  fill,
  goto,
  inside,
  not,
  required,
  select,
  status,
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
import { endingDetails, endingHeadlineField, endingToggle } from "./ending-card-locators";

export const editEndingCard = workflow("Edit a draft survey's ending card", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    workspaceId: workspace.id,
    status: "draft",
  });
  const nextHeadline = arbitrary(surveys.endingHeadline);
  const selectedSurvey = select(surveys, { id: survey.id });

  return {
    given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys/${survey.id}/edit`.expect(
        visible(endingToggle),
        not(visible(endingDetails)),
        visible(button("Save as draft"))
      ),
      click(endingToggle).expect(
        visible(endingDetails),
        visible(inside(endingDetails, endingHeadlineField)),
        not(value(inside(endingDetails, endingHeadlineField), nextHeadline))
      ),
      fill(inside(endingDetails, endingHeadlineField), nextHeadline).expect(
        value(inside(endingDetails, endingHeadlineField), nextHeadline)
      ),
      click(button("Save as draft")).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/edit`,
        ephemeral(visible(status("Changes saved.")).wait("slow")),
        updated(selectedSurvey, {
          endingHeadline: transform(({ after, before }) =>
            and(equals(after, nextHeadline), not(equals(after, before)))
          ),
        })
      ),
    ],
  };
});
