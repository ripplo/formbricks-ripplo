import {
  absent,
  actor,
  and,
  arbitrary,
  button,
  click,
  closed,
  dialog,
  ephemeral,
  equals,
  fill,
  goto,
  group,
  heading,
  inside,
  link,
  not,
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

const shareModal = surface(dialog("Share survey"), { overlay: true });
const prettyUrlTab = button("Pretty URL");
const slugInput = textbox("Custom Slug");

export const giveSurveyCustomShareUrl = workflow("Give a survey a custom share URL", () => {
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
  const newSlug = arbitrary(surveys.slug);
  closed(surveys);
  absent(surveys, { slug: newSlug });

  return {
    given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys`.expect(
        visible(heading("Surveys")),
        visible(inside(group(survey.name), link(survey.name)))
      ),
      click(inside(group(survey.name), link(survey.name))).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/summary`,
        visible(button("Share survey"))
      ),
      click(button("Share survey")).expect(visible(shareModal), visible(inside(shareModal, prettyUrlTab))),
      click(inside(shareModal, prettyUrlTab)).expect(
        visible(inside(shareModal, slugInput)),
        visible(inside(shareModal, button("Save")))
      ),
      fill(inside(shareModal, slugInput), newSlug).expect(value(inside(shareModal, slugInput), newSlug)),
      click(inside(shareModal, button("Save"))).expect(
        ephemeral(visible(status("Pretty URL saved successfully")).wait("slow")),
        not(visible(inside(shareModal, button("Save")))),
        updated(selectedSurvey, {
          slug: transform(({ after, before }) => and(equals(after, newSlug), not(equals(after, before)))),
        })
      ),
    ],
  };
});
