import { createRipplo } from "@ripplo/testing";
import { facts } from "./facts";
import { state } from "./state";
import { workflows } from "./workflows/index";

export default createRipplo({
  facts,
  state,
  viewports: ["desktop", "mobile"],
  workflows,
});
