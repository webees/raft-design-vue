import { HoverCardTrigger } from "reka-ui";
import { createTriggerPart } from "../../lib/create-trigger-part";
import { previewCard } from "./preview-card.variants";

export const PreviewCardTrigger = createTriggerPart({
  name: "RaftPreviewCardTrigger",
  component: HoverCardTrigger,
  dataSlot: "preview-card-trigger",
  classes: (className) => previewCard().trigger({ className }),
});
