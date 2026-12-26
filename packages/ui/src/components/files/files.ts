import type { ButtonHTMLAttributes, HTMLAttributes, ImgHTMLAttributes } from "vue";

import type { SlotPartProps } from "../../lib/create-slot-component";
import type { ScrollAreaProps } from "../scroll-area/types";

type DataAttributes = Record<`data-${string}`, string | undefined>;

type FileSlotProps = HTMLAttributes & SlotPartProps & DataAttributes;

export type FilesPanelProps = FileSlotProps;
export type FilesViewportProps = ScrollAreaProps & HTMLAttributes & DataAttributes;
export type FilesListProps = FileSlotProps;
export type FileRowProps = FileSlotProps;
export type FileRowOpenProps = ButtonHTMLAttributes & SlotPartProps & DataAttributes;
export type FileThumbnailProps = FileSlotProps;
export type FileImageProps = ImgHTMLAttributes &
  SlotPartProps &
  DataAttributes & {
    fit?: "contain" | "cover";
  };
export type FileContentProps = FileSlotProps;
export type FileNameProps = FileSlotProps;
export type FileMetaProps = FileSlotProps;
export type FileMetaItemProps = FileSlotProps;
export type FileActionsProps = FileSlotProps;

type ButtonComponentProps = InstanceType<
  typeof import("../button/Button.vue")["default"]
>["$props"];

export type FileActionProps = Omit<ButtonComponentProps, "variant" | "size"> &
  Pick<Partial<ButtonComponentProps>, "variant" | "size"> &
  ButtonHTMLAttributes &
  DataAttributes;
