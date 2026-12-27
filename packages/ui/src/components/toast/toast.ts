import {
  computed,
  inject,
  isVNode,
  type ComputedRef,
  type InjectionKey,
  type Ref,
  type VNodeChild,
} from "vue";
import {
  createToastManager as createRekaToastManager,
  useToastManager as useRekaToastManager,
} from "reka-ui";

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
type ToastStatus = "loading" | "success" | "error" | (string & {});

type ToastReferenceElement =
  | Element
  | {
      getBoundingClientRect(): DOMRect;
      contextElement?: Element;
    }
  | (() => Element)
  | null;

interface ToastActionOptions {
  label?: string;
  altText: string;
  closeOnClick?: boolean;
  onClick?: (event: MouseEvent) => void;
}

interface ToastPositionerOptions {
  anchor?: ToastReferenceElement;
  side?: "top" | "right" | "bottom" | "left";
  sideOffset?: number;
  align?: "start" | "center" | "end";
  alignOffset?: number;
  avoidCollisions?: boolean;
  collisionPadding?: number | Partial<Record<"top" | "right" | "bottom" | "left", number>>;
  [key: string]: unknown;
}

export interface ToastObject<Data extends object = ToastData> {
  id: string;
  open: boolean;
  title?: string;
  description?: string;
  type?: "foreground" | "background";
  status?: ToastStatus;
  duration?: number;
  actionProps?: ToastActionOptions;
  positionerProps?: ToastPositionerOptions;
  data?: Data;
  onClose?: () => void;
  onRemove?: () => void;
  updateKey: number;
}

interface ToastManagerAddOptions<Data extends object = ToastData>
  extends Omit<ToastObject<Data>, "id" | "open" | "updateKey"> {
  id?: string;
}

type ToastManagerUpdateOptions<Data extends object = ToastData> = Partial<
  Omit<ToastObject<Data>, "id" | "open" | "updateKey">
>;

type ToastPromiseState<Value, Data extends object> =
  | string
  | ToastManagerUpdateOptions<Data>
  | ((value: Value) => string | ToastManagerUpdateOptions<Data>);

interface ToastPromiseOptions<Value, Data extends object> {
  loading: string | ToastManagerAddOptions<Data>;
  success: ToastPromiseState<Value, Data>;
  error: ToastPromiseState<unknown, Data>;
}

export interface ToastManager<Data extends object = ToastData> {
  add: <Item extends Data = Data>(options: ToastManagerAddOptions<Item>) => string;
  close: (id?: string) => void;
  update: <Item extends Data = Data>(
    id: string,
    updates:
      | ToastManagerUpdateOptions<Item>
      | ((previous: ToastObject<Item>) => ToastManagerUpdateOptions<Item>),
  ) => void;
  promise: <Value, Item extends Data = Data>(
    promise: Promise<Value>,
    options: ToastPromiseOptions<Value, Item>,
  ) => Promise<Value>;
}

export interface UseToastManager<Data extends object = ToastData> extends ToastManager<Data> {
  toasts: Readonly<Ref<ToastObject<Data>[]>>;
}

export interface ToastActionCommand {
  label: VNodeChild;
  altText?: string;
  closeOnClick?: boolean;
  onClick?: (event: MouseEvent) => void;
}

export type ToastCommandOptions<Data extends object = ToastData> = Omit<
  Partial<ToastObject<Data>>,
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

const managerTiming = new WeakMap<ToastManager, { actionTimeout: number }>();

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
): ToastActionOptions | undefined {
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
  manager: ToastManager,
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

export function createToastManager(): ToastManager {
  return createRekaToastManager() as unknown as ToastManager;
}

export const defaultToastManager: ToastManager = createToastManager();

export function toastCommands(manager: ToastManager) {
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

export function setToastManagerActionTimeout(manager: ToastManager, value: number) {
  managerTiming.set(manager, { actionTimeout: value });
}

export function clearToastManagerTiming(manager: ToastManager) {
  managerTiming.delete(manager);
}

export function useToastManager<Data extends object = ToastData>(): UseToastManager<Data> {
  return useRekaToastManager<Data>() as unknown as UseToastManager<Data>;
}

export function setDefaultToastActionTimeout(value: number) {
  managerTiming.set(defaultToastManager, { actionTimeout: value });
}
