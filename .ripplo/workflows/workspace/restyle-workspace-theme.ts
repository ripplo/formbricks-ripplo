import {
  actor,
  and,
  button,
  click,
  ephemeral,
  equals,
  exact,
  fill,
  goto,
  heading,
  inside,
  link,
  not,
  region,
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
import { organizations, users, workspaces } from "../../state";

const themeCard = region("Theme");
const brandColorField = inside(themeCard, textbox("Primary color"));
const saveButton = inside(themeCard, button("Save"));

export const restyleWorkspaceTheme = workflow("Restyle a workspace's theme", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const nextBrandColor = "dc2626";
  const workspace = required(workspaces, {
    organizationId: organization.id,
    brandColor: "1e40af",
  });
  const selectedWorkspace = select(workspaces, { id: workspace.id });

  return {
    given: [viewport.desktop, organization, me, workspace, actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/settings/workspace/general`.expect(visible(link("Appearance"))),
      click(link("Appearance")).expect(
        url.path.is`/workspaces/${workspace.id}/settings/workspace/look`,
        visible(heading("Appearance")),
        visible(themeCard),
        visible(brandColorField),
        visible(saveButton)
      ),
      fill(brandColorField, nextBrandColor).expect(value(brandColorField, nextBrandColor)),
      click(saveButton).expect(
        ephemeral(visible(status("Styling updated successfully")).wait("slow")),
        updated(selectedWorkspace, {
          brandColor: transform(({ after, before }) =>
            and(equals(after, exact(nextBrandColor)), not(equals(after, before)))
          ),
        })
      ),
    ],
  };
});
