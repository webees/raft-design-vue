import {
  computed,
  inject,
  isVNode,
  type ComputedRef,
  type InjectionKey,
  type VNodeChild,
} from "vue";
import {
  createToastManager as createRekaToastManager,
  useToastManager as useRekaToastManager,
} from "reka-ui";
import type { GlobalToastManager, ToastObject as RekaToastObject } from "reka-ui";

export type ToastIntent = "info" | "success" | "warning" | "error";

export interface ToastData extends Record<string, unknown> {
  intent?: ToastIntent;
  hasClose?: boolean;
  hasIcon?: boolean;
  hasProgress?: boolean;
  hasAction?: boolean;
  contentClassName?: string;
  leading?: VNodeChild;
  actionLabel?: VNodeChild;
}
export type ToastObject<Data extends object = ToastData> = RekaToastObject<Data>;

export interface ToastActionCommand {
  label: VNodeChild;
  altText?: string;
  closeOnClick?: boolean;
  onClick?: (event: MouseEvent) => void;
}

export type ToastCommandOptions<Data extends object = ToastData> = Omit<
  Partial<RekaToastObject<Data>>,
  "actionProps" | "data" | "title" | "type" | "open" | "updateKey"
> & {
  action?: ToastActionCommand;
  contentClassName?: string;
  data?: Partial<Data>;
  dismissible?: boolean;
  icon?: boolean;
  leading?: VNodeChild;
  progress?: boolean;
  timeout?: number;
};

export type ToastAddOptions<Data extends object = ToastData> = ToastCommandOptions<Data> & {
  title: string;
  type?: ToastIntent;
};

export const DEFAULT_TOAST_TIMEOUT_MS = 5000;
export const DEFAULT_TOAST_ACTION_TIMEOUT_MS = 8000;

const managerTiming = new WeakMap<GlobalToastManager, { actionTimeout: number }>();

export function resolveToastActionTimeout(timeout: number, actionTimeout?: number): number {
  if (actionTimeout !== undefined) return actionTimeout;
  return timeout > 0 ? Math.max(timeout, DEFAULT_TOAST_ACTION_TIMEOUT_MS) : 0;
}

function getNodeLabel(node: VNodeChild): string | undefined {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) {
    for (const child of node) {
      const label = getNodeLabel(child);
      if (label) return label;
    }
  }
  if (isVNode(node)) {
    const children = node.children;
    if (typeof children === "string" || typeof children === "number") {
      return String(children);
    }
    if (Array.isArray(children)) return getNodeLabel(children as VNodeChild);
  }
  return undefined;
}

function toActionProps(
  action: ToastActionCommand | undefined,
  fallbackLabel: string,
): RekaToastObject<ToastData>["actionProps"] {
  if (!action) return undefined;
  const label = getNodeLabel(action.label) ?? fallbackLabel;
  return {
    label,
    altText: action.altText ?? label,
    closeOnClick: action.closeOnClick,
    onClick: action.onClick,
  };
}

function addDefaultToast(
  manager: GlobalToastManager,
  intent: ToastIntent,
  title: string,
  options: ToastCommandOptions = {},
): string {
  const {
    action,
    contentClassName,
    dismissible = false,
    icon = true,
    leading,
    progress = false,
    data,
    duration,
    timeout,
    ...toastOptions
  } = options;

  const needsActionTime = intent === "error" || Boolean(action);
  const resolvedDuration =
    timeout ??
    duration ??
    (needsActionTime
      ? (managerTiming.get(manager)?.actionTimeout ?? DEFAULT_TOAST_ACTION_TIMEOUT_MS)
      : undefined);

  return manager.add({
    ...toastOptions,
    title,
    duration: resolvedDuration,
    type: intent === "error" ? "foreground" : "background",
    actionProps: toActionProps(action, title),
    data: {
      ...data,
      intent,
      hasAction: Boolean(action),
      hasClose: dismissible,
      hasIcon: icon,
      hasProgress: progress,
      contentClassName,
      leading,
      actionLabel: action?.label,
    } satisfies ToastData,
  });
}

export function createToastManager(): GlobalToastManager {
  return createRekaToastManager();
}

export const defaultToastManager: GlobalToastManager = createToastManager();

export function toastCommands(manager: GlobalToastManager) {
  return {
    add(options: ToastAddOptions) {
      const { title, type = "info", ...toastOptions } = options;
      return addDefaultToast(manager, type, title, toastOptions);
    },
    info(title: string, options?: ToastCommandOptions) {
      return addDefaultToast(manager, "info", title, options);
    },
    success(title: string, options?: ToastCommandOptions) {
      return addDefaultToast(manager, "success", title, options);
    },
    warning(title: string, options?: ToastCommandOptions) {
      return addDefaultToast(manager, "warning", title, options);
    },
    error(title: string, options?: ToastCommandOptions) {
      return addDefaultToast(manager, "error", title, options);
    },
    dismiss(id?: string) {
      return manager.close(id);
    },
  };
}

export const toast = toastCommands(defaultToastManager);
export type ToastCommands = typeof toast;

export const TOAST_COMMANDS_KEY: InjectionKey<ComputedRef<ToastCommands>> =
  Symbol("raft-toast-commands");

export function useToast(): ToastCommands {
  return inject(
    TOAST_COMMANDS_KEY,
    computed(() => toast),
  ).value;
}

export function setToastManagerActionTimeout(manager: GlobalToastManager, value: number) {
  managerTiming.set(manager, { actionTimeout: value });
}

export function clearToastManagerTiming(manager: GlobalToastManager) {
  managerTiming.delete(manager);
}

export function useToastManager<Data extends object = ToastData>() {
  return useRekaToastManager<Data>();
}

export function setDefaultToastActionTimeout(value: number) {
  managerTiming.set(defaultToastManager, { actionTimeout: value });
}
