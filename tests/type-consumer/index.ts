import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  ButtonSplit,
  ButtonSplitMain,
  ButtonSplitMenu,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  HelperTextContent,
  helperText,
  isHelperText,
  readOverflowEdge,
  useOverflowEdges,
  useOverlayPortalNode,
  usePortalContainer,
  type ButtonSize,
  type ButtonSplitMainProps,
  type ButtonSplitMenuProps,
  type ButtonSplitProps,
  type ButtonVariant,
  type HelperText,
  type HelperTextSlotProps,
  type OverflowEdge,
  type PortalContainerProviderProps,
  type UseOverflowEdgesOptions,
} from "@webees/raft-design-vue";
import {
  SheetPopupBoundary,
  type ContextMenuPinnedFooterProps,
  type DropdownMenuPinnedFooterProps,
  InboxItemSkeleton as WipInboxItemSkeleton,
  type InboxItemLineProps,
  type PopoverBodyProps,
  type SheetPopupBoundaryProps,
} from "@webees/raft-design-vue/wip";

// @ts-expect-error wip-only type must not leak into the root entry
import type { SheetPopupBoundaryProps as WrongRootSheetPopupBoundaryProps } from "@webees/raft-design-vue";

type WipOnlyTypeLeakCheck = WrongRootSheetPopupBoundaryProps;

const variant: ButtonVariant = "primary";
const size: ButtonSize = "md";
// @ts-expect-error the public button size union rejects unknown literals
const invalidSize: ButtonSize = "not-a-size";

void variant;
void size;
void invalidSize;
void Button;
void ButtonSplit;
void ButtonSplitMain;
void ButtonSplitMenu;
void Dialog;
void DialogContent;
void DialogDescription;
void DialogFooter;
void DialogHeader;
void DialogTitle;
void Select;
void SelectContent;
void SelectItem;
void SelectTrigger;
void SelectValue;
void Table;
void TableBody;
void TableCell;
void TableHead;
void TableHeader;
void TableRow;
void AlertDialog;
void AlertDialogAction;
void AlertDialogCancel;
void AlertDialogContent;
void AlertDialogDescription;
void AlertDialogFooter;
void AlertDialogHeader;
void AlertDialogTitle;

// The `/wip` entry must resolve to the same parts as the root barrel.
const lineProps: Partial<InboxItemLineProps> = {};
const bodyProps: Partial<PopoverBodyProps> = {};
const helper: HelperText = helperText("Consequence", {
  why: "consequence",
  about: "the field",
});
// @ts-expect-error helper text only accepts the documented why categories
helperText("Consequence", { why: "style", about: "focus" });
const helperSlot: HelperTextSlotProps<{ label: string }> = {
  label: "Label",
  children: helper,
};
const edge: OverflowEdge | null = readOverflowEdge(document.createElement("div"));
const overflowOptions: UseOverflowEdgesOptions = { enabled: true };
const overflowRegister = useOverflowEdges<HTMLDivElement>(overflowOptions);
const portalContainer: HTMLElement | null | undefined = usePortalContainer();
const overlayPortal: HTMLElement | null = useOverlayPortalNode();
const portalProps: PortalContainerProviderProps = { container: null };
const boundaryProps: SheetPopupBoundaryProps = { head: null };
const contextFooterProps: ContextMenuPinnedFooterProps = { "data-testid": "footer" };
const dropdownFooterProps: DropdownMenuPinnedFooterProps = { "data-testid": "footer" };

// @ts-expect-error public APIs return values, not refs
const invalidPortalRef = usePortalContainer().value;
// @ts-expect-error public APIs return values, not refs
const invalidOverlayRef = useOverlayPortalNode().value;
const wipOnlyTypeLeakCheck: WipOnlyTypeLeakCheck | null = null;

void WipInboxItemSkeleton;
void lineProps;
void bodyProps;
void HelperTextContent;
void helper;
void helperSlot;
void isHelperText(helper);
void edge;
void overflowRegister;
void portalContainer;
void overlayPortal;
void portalProps;
void boundaryProps;
void contextFooterProps;
void dropdownFooterProps;
void SheetPopupBoundary;
void invalidPortalRef;
void invalidOverlayRef;
void wipOnlyTypeLeakCheck;

const splitProps: Partial<ButtonSplitProps> = { disabled: false };
const splitMainProps: ButtonSplitMainProps = {
  as: "a",
  asChild: true,
  nativeButton: false,
  focusableWhenDisabled: true,
  type: "submit",
  loadingLabel: "Preparing",
  variant: "primary",
  size: "lg",
};
const splitMenuProps: ButtonSplitMenuProps = {
  asChild: true,
  type: "button",
  variant: "warning",
};

void splitProps;
void splitMainProps;
void splitMenuProps;
