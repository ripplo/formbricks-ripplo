import {
  absent,
  actor,
  and,
  arbitrary,
  button,
  click,
  closed,
  dialog,
  equals,
  fill,
  goto,
  heading,
  inside,
  not,
  required,
  select,
  surface,
  text,
  textbox,
  transform,
  updated,
  url,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, users } from "../../state";

const confirmPasswordDialog = surface(dialog("Confirm password"), { overlay: true });
const passwordField = textbox("password");

export const changeOwnEmail = workflow("Change your account email", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const nextEmail = arbitrary(users.email);
  closed(users);
  absent(users, { email: nextEmail });
  const emailField = textbox("Email");

  return {
    given: [viewport.desktop, organization, me, actor.set(me)],
    steps: [
      goto`/account/settings/profile`.expect(
        visible(heading("Profile")),
        visible(emailField),
        value(emailField, me.email),
        text(button("Language"), "English (US)"),
        visible(button("Update"))
      ),
      fill(emailField, nextEmail).expect(value(emailField, nextEmail)),
      click(button("Update")).expect(
        visible(confirmPasswordDialog),
        visible(inside(confirmPasswordDialog, passwordField)),
        visible(inside(confirmPasswordDialog, button("Confirm")))
      ),
      fill(inside(confirmPasswordDialog, passwordField), me.password).expect(
        value(inside(confirmPasswordDialog, passwordField), me.password)
      ),
      click(inside(confirmPasswordDialog, button("Confirm"))).expect(
        url.path.is`/email-change-without-verification-success`,
        visible(heading("Email changed successfully")),
        actor.is(actor.anonymous),
        updated(select(users, { id: me.id }), {
          email: transform(({ after, before }) => and(equals(after, nextEmail), not(equals(after, before)))),
        })
      ),
    ],
  };
});
