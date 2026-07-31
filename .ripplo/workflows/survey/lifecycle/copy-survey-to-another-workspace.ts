import {
  actor,
  button,
  click,
  closed,
  combobox,
  created,
  dialog,
  ephemeral,
  fill,
  generated,
  goto,
  heading,
  inside,
  link,
  menu,
  menuitem,
  not,
  option,
  required,
  s,
  status,
  surface,
  url,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, surveys, users, workspaces } from "../../../state";

const surveyOptionsMenu = surface(menu("Open options"), { overlay: true });
const copyModal = surface(dialog("Copy survey"), { overlay: true });
const targetWorkspaceField = combobox("Target workspaces");

export const copySurveyToAnotherWorkspace = workflow("Copy a survey to another workspace", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const targetWorkspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, {
    slug: null,
    workspaceId: workspace.id,
  });
  closed(surveys);

  return {
    given: [viewport.desktop, organization, me, workspace, targetWorkspace, survey, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/surveys`.expect(
        visible(heading("Surveys")),
        visible(link(survey.name)),
        visible(button("Open options"))
      ),
      click(button("Open options")).expect(
        visible(surveyOptionsMenu),
        visible(inside(surveyOptionsMenu, menuitem("Copy to...")))
      ),
      click(inside(surveyOptionsMenu, menuitem("Copy to..."))).expect(
        not(visible(surveyOptionsMenu)),
        visible(copyModal),
        visible(inside(copyModal, targetWorkspaceField)),
        not(value(inside(copyModal, targetWorkspaceField), targetWorkspace.name)),
        visible(inside(copyModal, button("Copy survey")))
      ),
      fill(inside(copyModal, targetWorkspaceField), targetWorkspace.name).expect(
        value(inside(copyModal, targetWorkspaceField), targetWorkspace.name),
        visible(option(targetWorkspace.name))
      ),
      click(option(targetWorkspace.name)).expect(
        not(visible(option(targetWorkspace.name))),
        not(value(inside(copyModal, targetWorkspaceField), targetWorkspace.name))
      ),
      click(inside(copyModal, button("Copy survey"))).expect(
        not(visible(copyModal)),
        url.path.is`/workspaces/${workspace.id}/surveys`,
        ephemeral(visible(status("Survey copied successfully")).wait("slow")),
        created(surveys, {
          blockCount: survey.blockCount,
          displayOption: survey.displayOption,
          endingHeadline: survey.endingHeadline,
          firstQuestionHeadline: survey.firstQuestionHeadline,
          firstQuestionRequired: survey.firstQuestionRequired,
          logicRuleCount: survey.logicRuleCount,
          name: generated(),
          pin: survey.pin,
          questionCount: survey.questionCount,
          responseLimit: survey.responseLimit,
          singleUseEnabled: survey.singleUseEnabled,
          slug: null,
          status: "draft",
          type: survey.type,
          welcomeCardEnabled: survey.welcomeCardEnabled,
          workspaceId: targetWorkspace.id,
        })
      ),
      goto`/workspaces/${targetWorkspace.id}/surveys`.expect(
        visible(heading("Surveys")),
        visible(link(s`${survey.name} (copy)`))
      ),
    ],
  };
});
