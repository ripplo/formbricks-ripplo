import { button, exact, region, surface, textbox } from "@ripplo/testing";

export const endingToggle = button("Toggle ending details");

export const endingDetails = surface(region("Ending details"));

export const endingHeadlineField = textbox(exact("Note*"));
