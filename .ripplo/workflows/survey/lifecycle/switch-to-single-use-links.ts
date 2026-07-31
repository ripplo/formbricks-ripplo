import {
  actor,
  and,
  button,
  checked,
  click,
  dialog,
  equals,
  exact,
  goto,
  group,
  heading,
  inside,
  link,
  not,
  required,
  select,
  surface,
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

const shareModal = surface(dialog("Share survey"), { overlay: true });
const confirmModal = surface(dialog("Are you sure? This can break active embeddings"), { overlay: true });
const multiUseSwitch = switchControl("Multi-use link");
const singleUseSwitch = switchControl("Single-use links");

export const switchToSingleUseLinks = workflow("Switch a survey to single-use links", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    pin: null,
    singleUseEnabled: false,
    status: "inProgress",
    type: "link",
    welcomeCardEnabled: false,
    workspaceId: workspace.id,
  });
  const selectedSurvey = select(surveys, { id: survey.id });
  const questionField = textbox(survey.firstQuestionHeadline);

  return {
    given: [viewport.desktop, organization, me, workspace, survey, actor.set(me)],
    steps: [
      goto`/s/${survey.id}`.expect(visible(questionField)),
      goto`/workspaces/${workspace.id}/surveys`.expect(
        visible(heading("Surveys")),
        visible(inside(group(survey.name), link(survey.name)))
      ),
      click(inside(group(survey.name), link(survey.name))).expect(
        url.path.is`/workspaces/${workspace.id}/surveys/${survey.id}/summary`,
        visible(button("Share survey"))
      ),
      click(button("Share survey")).expect(
        visible(shareModal),
        visible(inside(shareModal, multiUseSwitch)),
        checked(inside(shareModal, multiUseSwitch)),
        not(checked(inside(shareModal, singleUseSwitch)))
      ),
      click(inside(shareModal, multiUseSwitch)).expect(
        visible(confirmModal),
        visible(inside(confirmModal, button("Disable multi-use link")))
      ),
      click(inside(confirmModal, button("Disable multi-use link"))).expect(
        not(visible(confirmModal)),
        not(checked(inside(shareModal, multiUseSwitch))),
        checked(inside(shareModal, singleUseSwitch)),
        updated(selectedSurvey, {
          singleUseEnabled: transform(({ after, before }) =>
            and(equals(after, exact(true)), not(equals(after, before)))
          ),
        })
      ),
      goto`/s/${survey.id}`.expect(visible(heading("This looks fishy.")), not(visible(questionField))),
    ],
  };
});
