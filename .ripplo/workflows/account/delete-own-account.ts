import {
  actor,
  button,
  click,
  closed,
  deleted,
  dialog,
  fill,
  goto,
  heading,
  inside,
  not,
  required,
  s,
  select,
  surface,
  textbox,
  url,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, users } from "../../state";

const deleteAccountDialog = surface(dialog("Delete Account"), { overlay: true });

export const deleteOwnAccount = workflow("Delete your own account", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const coOwner = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  closed(users);
  const emailConfirmation = textbox(
    s`Please enter ${me.email} in the following field to confirm the definitive deletion of your account:`
  );
  const passwordConfirmation = textbox("Password");

  return {
    given: [viewport.desktop, organization, me, coOwner, actor.set(me)],
    steps: [
      goto`/account/settings/profile`.expect(
        visible(heading("Profile")),
        visible(button("Delete My Account"))
      ),
      click(button("Delete My Account")).expect(
        visible(deleteAccountDialog),
        visible(inside(deleteAccountDialog, emailConfirmation)),
        visible(inside(deleteAccountDialog, passwordConfirmation)),
        visible(inside(deleteAccountDialog, button("Delete")))
      ),
      fill(inside(deleteAccountDialog, emailConfirmation), me.email).expect(
        value(inside(deleteAccountDialog, emailConfirmation), me.email)
      ),
      fill(inside(deleteAccountDialog, passwordConfirmation), me.password).expect(
        value(inside(deleteAccountDialog, passwordConfirmation), me.password)
      ),
      click(inside(deleteAccountDialog, button("Delete"))).expect(
        url.path.is`/auth/login`,
        visible(button("Log in with Email")),
        not(visible(deleteAccountDialog)),
        actor.is(actor.anonymous),
        deleted(select(users, { id: me.id }))
      ),
    ],
  };
});
