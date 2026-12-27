<script setup lang="ts">
import type { CSSProperties, Component } from "vue";
import { Inbox } from "lucide-vue-next";

import AlertDialogConfirmAction from "./AlertDialogConfirmAction.vue";
import AvatarBadgePresence from "./AvatarBadgePresence.vue";
import AvatarPreview from "./AvatarPreview.vue";
import BannerActionVariants from "./BannerActionVariants.vue";
import BannerInfo from "./BannerInfo.vue";
import { Button } from "../../src/components/button";
import ButtonSplitStates from "./ButtonSplitStates.vue";
import DialogFooterNote from "./DialogFooterNote.vue";
import {
  EmptyState,
  EmptyStateContent,
  EmptyStateIcon,
  EmptyStateTitle,
} from "../../src/components/empty-state";
import Input from "../../src/components/input/Input.vue";
import ListRowAccordion from "./ListRowAccordion.vue";
import ListRowActions from "./ListRowActions.vue";
import ListRowPeople from "./ListRowPeople.vue";
import ListRowSettings from "./ListRowSettings.vue";
import PopoverLongList from "./PopoverLongList.vue";
import SelectFit from "./SelectFit.vue";
import SwitchStates from "./SwitchStates.vue";
import TabsPlacement from "./TabsPlacement.vue";
import ToastToast from "./ToastToast.vue";

const params = new URLSearchParams(window.location.search);
const caseName = params.get("case") ?? "button";
const theme = params.get("theme") === "dark" ? "dark" : "light";

const fontStack = '"Visual Space Grotesk", Arial, sans-serif';
const monoStack = '"Visual Space Mono", ui-monospace, monospace';
const rootStyle: CSSProperties = {
  colorScheme: theme,
  width: "100%",
  height: "100dvh",
  backgroundColor: "var(--layer-canvas)",
  "--heading-font": fontStack,
  "--sans-font": fontStack,
  "--mono-font": monoStack,
} as CSSProperties;

const caseComponents: Record<string, Component> = {
  "alert-dialog": AlertDialogConfirmAction,
  "avatar-badge": AvatarBadgePresence,
  "avatar-preview": AvatarPreview,
  "banner-action": BannerActionVariants,
  "banner-info": BannerInfo,
  "button-split": ButtonSplitStates,
  "dialog-footer": DialogFooterNote,
  "list-row-accordion": ListRowAccordion,
  "list-row-actions": ListRowActions,
  "list-row-people": ListRowPeople,
  "list-row-settings": ListRowSettings,
  "popover-long-list": PopoverLongList,
  "select-fit": SelectFit,
  "switch-states": SwitchStates,
  "tabs-placement": TabsPlacement,
  "toast-toast": ToastToast,
};
</script>

<template>
  <div :class="theme" :style="rootStyle">
    <div
      class="flex size-full min-h-28 min-w-0 items-center justify-center p-4"
    >
      <div
        data-vcase-root
        class="flex min-w-0 w-full max-w-full flex-wrap items-center justify-center gap-2.5"
      >
        <Button v-if="caseName === 'button'" size="md">Button</Button>
        <Input
          v-else-if="caseName === 'input'"
          placeholder="you@example.com"
          style="width: 20rem"
        />
        <EmptyState v-else-if="caseName === 'empty-state'">
          <EmptyStateContent>
            <EmptyStateIcon>
              <Inbox />
            </EmptyStateIcon>
            <EmptyStateTitle>No messages yet</EmptyStateTitle>
          </EmptyStateContent>
        </EmptyState>
        <component
          :is="caseComponents[caseName]"
          v-else-if="caseComponents[caseName]"
        />
      </div>
    </div>
  </div>
</template>
