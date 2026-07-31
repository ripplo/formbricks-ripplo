import {
  actor,
  button,
  click,
  fill,
  goto,
  link,
  not,
  required,
  textbox,
  url,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, surveys, users, workspaces } from "../../state";

export const signInWithEmailAndPassword = workflow(
  "Sign in through the login form and land in the workspace",
  () => {
    const organization = required(organizations, {});
    const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
    const workspace = required(workspaces, { organizationId: organization.id });
    const survey = required(surveys, { workspaceId: workspace.id, slug: null });

    const emailField = textbox("Email address");
    const passwordField = textbox("password");
    const loginButton = button("Log in with Email");

    return {
      given: [viewport.desktop, organization, me, workspace, survey, actor.anonymous],
      steps: [
        goto`/auth/login`.expect(visible(loginButton), not(visible(emailField))),
        click(loginButton).expect(visible(emailField), visible(passwordField)),
        fill(emailField, me.email).expect(value(emailField, me.email)),
        fill(passwordField, me.password).expect(value(passwordField, me.password)),
        click(loginButton).expect(
          url.path.is`/workspaces/${workspace.id}/surveys`,
          visible(link(survey.name))
        ),
      ],
    };
  }
);
