import {
  actor,
  checked,
  click,
  goto,
  heading,
  not,
  required,
  s,
  select,
  switchControl,
  updated,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, surveyAlerts, surveys, users, workspaces } from "../../state";

export const turnOffEmailAlertsForSurvey = workflow("Turn off email alerts for a survey", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const survey = required(surveys, { slug: null, workspaceId: workspace.id });
  const alert = required(surveyAlerts, { surveyId: survey.id, userId: me.id, enabled: true });
  const selectedAlert = select(surveyAlerts, { id: alert.id });
  const surveyAlertSwitch = switchControl(s`Toggle notification settings for ${survey.name}`);

  return {
    given: [viewport.desktop, organization, me, workspace, survey, alert, actor.set(me)],
    steps: [
      goto`/account/settings/notifications`.expect(
        visible(heading("Notifications")),
        visible(surveyAlertSwitch),
        checked(surveyAlertSwitch)
      ),
      click(surveyAlertSwitch).expect(
        not(checked(surveyAlertSwitch)),
        updated(selectedAlert, { enabled: false })
      ),
    ],
  };
});
