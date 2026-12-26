import {
  AlertDialogDescription as RekaAlertDialogDescription,
  AlertDialogTitle as RekaAlertDialogTitle,
  AlertDialogTrigger as RekaAlertDialogTrigger,
} from "reka-ui";

import { fixedPartFactory, rekaPart } from "../../lib/slot-part";
import { alertDialog } from "./alert-dialog.variants";

const part = fixedPartFactory(alertDialog);

export const AlertDialogBody = part("AlertDialogBody", "body");
export const AlertDialogDescription = rekaPart(
  "RaftAlertDialogDescription",
  RekaAlertDialogDescription,
  "alert-dialog-description",
  (className) => alertDialog().description({ className }),
  "AlertDialogDescription",
);
export const AlertDialogHeader = part("AlertDialogHeader", "header");
export const AlertDialogTitle = rekaPart(
  "RaftAlertDialogTitle",
  RekaAlertDialogTitle,
  "alert-dialog-title",
  (className) => alertDialog().title({ className }),
);
export const AlertDialogTrigger = rekaPart(
  "RaftAlertDialogTrigger",
  RekaAlertDialogTrigger,
  "alert-dialog-trigger",
);
