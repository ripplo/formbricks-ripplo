import {
  actor,
  and,
  button,
  click,
  equals,
  exact,
  exclusive,
  goto,
  heading,
  inside,
  menu,
  not,
  required,
  role,
  select,
  surface,
  text,
  transform,
  updated,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, users } from "../../state";

const englishHeading = heading("Profile");
const germanHeading = heading("Profil");
const englishLanguageField = button("Language");
const germanLanguageField = button("Sprache");
const englishSubmit = button("Update");
const germanSubmit = button("Aktualisieren");
const headingShown = exclusive({ english: visible(englishHeading), german: visible(germanHeading) });
const languageMenu = surface(menu("Language"), { overlay: true });
const englishOption = inside(languageMenu, role("menuitemradio", "English (US)"));
const germanOption = inside(languageMenu, role("menuitemradio", "German (Deutsch)"));

export const switchDisplayLanguage = workflow("Switch your display language", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });

  return {
    given: [viewport.desktop, organization, me, actor.set(me)],
    steps: [
      goto`/account/settings/profile`.expect(
        headingShown.english,
        visible(englishLanguageField),
        text(englishLanguageField, "English (US)"),
        visible(englishSubmit)
      ),
      click(englishLanguageField).expect(
        visible(languageMenu),
        visible(germanOption),
        visible(englishOption)
      ),
      click(germanOption).expect(
        not(visible(languageMenu)),
        headingShown.english,
        visible(englishLanguageField),
        visible(englishSubmit),
        text(englishLanguageField, "German (Deutsch)")
      ),
      click(englishSubmit).expect(
        headingShown.german,
        updated(select(users, { id: me.id }), {
          locale: transform(({ after, before }) =>
            and(equals(after, exact("de-DE")), not(equals(after, before)))
          ),
        })
      ),
      goto`/account/settings/profile`.expect(
        visible(germanLanguageField),
        text(germanLanguageField, "German (Deutsch)"),
        visible(germanSubmit)
      ),
    ],
  };
});
