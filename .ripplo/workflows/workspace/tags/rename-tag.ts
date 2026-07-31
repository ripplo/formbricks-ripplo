import {
  actor,
  and,
  arbitrary,
  closed,
  equals,
  fill,
  goto,
  heading,
  inside,
  not,
  press,
  region,
  required,
  role,
  select,
  transform,
  updated,
  value,
  viewport,
  visible,
  workflow,
} from "@ripplo/testing";
import { organizations, tags, users, workspaces } from "../../../state";

const manageTagsCard = region("Manage Tags");
const tagNameField = inside(manageTagsCard, role("textbox"));

export const renameTag = workflow("Rename a tag", () => {
  const organization = required(organizations, {});
  const me = required(users, { locale: "en-US", organizationId: organization.id, role: "owner" });
  const workspace = required(workspaces, { organizationId: organization.id });
  const tag = required(tags, { workspaceId: workspace.id });
  const nextName = arbitrary(tags.name);
  const selectedTag = select(tags, { id: tag.id });

  return {
    given: [viewport.desktop, organization, me, workspace, tag, closed(tags), actor.set(me)],
    steps: [
      goto`/workspaces/${workspace.id}/settings/workspace/tags`.expect(
        visible(inside(manageTagsCard, heading("Manage Tags"))),
        visible(tagNameField),
        value(tagNameField, tag.name),
        not(value(tagNameField, nextName))
      ),
      fill(tagNameField, nextName).expect(value(tagNameField, nextName)),
      press("Tab", tagNameField).expect(
        updated(selectedTag, {
          name: transform(({ after, before }) => and(equals(after, nextName), not(equals(after, before)))),
        })
      ),
    ],
  };
});
