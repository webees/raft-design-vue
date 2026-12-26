import {
  DialogDescription as RekaDialogDescription,
  DialogTrigger as RekaDialogTrigger,
} from "reka-ui";

import { fixedPartFactory, rekaPart } from "../../lib/slot-part";
import { dialog } from "./dialog.variants";

const part = fixedPartFactory(dialog);

export const DialogDescription = rekaPart(
  "RaftDialogDescription",
  RekaDialogDescription,
  "dialog-description",
  (className) => dialog().description({ className }),
  "DialogDescription",
);
export const DialogFooterActions = part("DialogFooterActions", "footerActions");
export const DialogFooterNote = part("DialogFooterNote", "footerNote", "p", {
  helperText: "DialogFooterNote",
});
export const DialogTrigger = rekaPart("RaftDialogTrigger", RekaDialogTrigger, "dialog-trigger");
