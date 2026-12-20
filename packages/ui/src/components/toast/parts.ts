import { fixedPartFactory } from "../../lib/slot-part";
import { toast } from "./toast.recipe";

const part = fixedPartFactory(toast);

export const ToastActions = part("ToastActions", "actions");
export const ToastBody = part("ToastBody", "body");
