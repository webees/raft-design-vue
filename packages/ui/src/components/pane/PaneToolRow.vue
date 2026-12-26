<script setup lang="ts">
import { EllipsisVertical } from "lucide-vue-next";

import { cn, type ClassValue } from "../../lib/cn";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../dropdown-menu/index";
import { FitToolbar } from "../fit-toolbar/index";
import { PanelAction } from "../panel/index";
import { Tooltip, TooltipContent, TooltipTrigger } from "../tooltip/index";
import { pane } from "./pane.recipe";

defineOptions({ name: "RaftPaneToolRow", inheritAttrs: false });

const props = withDefaults(
  defineProps<{ label: string; menuLabel?: string; menuHandsFocus?: () => boolean }>(),
  { menuLabel: "More actions" },
);
const attrs = useAttrs();
const slots = useSlots();
const styles = pane();
const toolRowClass = computed(() => styles.toolRow({ className: cn(attrs.class as ClassValue) }));
const finalFocus = () => !props.menuHandsFocus?.();
</script>

<template>
  <div v-bind="{ ...attrs, class: undefined }" data-slot="pane-tool-row" :class="toolRowClass">
    <FitToolbar :aria-label="label" :class="styles.toolbar()">
      <slot />
    </FitToolbar>
    <DropdownMenu v-if="slots.menu">
      <Tooltip>
        <TooltipTrigger as-child>
          <DropdownMenuTrigger as-child>
            <PanelAction :aria-label="menuLabel" data-pane-tool-row-menu="">
              <EllipsisVertical />
            </PanelAction>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{{ menuLabel }}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent
        align="end"
        :side-offset="4"
        :aria-label="menuLabel"
        :class="styles.menu()"
        :final-focus="finalFocus"
      >
        <slot name="menu" />
      </DropdownMenuContent>
    </DropdownMenu>
  </div>
</template>
