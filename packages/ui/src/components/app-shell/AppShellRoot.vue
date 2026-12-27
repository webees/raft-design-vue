<script setup lang="ts">
import { normalizeStyle, type StyleValue } from "vue";

import { cn } from "../../lib/cn";
import { appShell } from "./app-shell.variants";
import { appShellSidebarKey } from "./app-shell-context";

defineOptions({ name: "RaftAppShellRoot", inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    defaultSidebarOpen?: boolean;
    sidebarCollapsible?: boolean;
    sidebarOpen?: boolean;
  }>(),
  {
    defaultSidebarOpen: true,
    sidebarCollapsible: false,
    sidebarOpen: undefined,
  },
);

const emit = defineEmits<{ sidebarOpenChange: [open: boolean] }>();

const attrs = useAttrs();

const uncontrolledOpen = ref(props.defaultSidebarOpen);
const controlled = computed(() => props.sidebarOpen !== undefined);
const open = computed(() =>
  controlled.value ? Boolean(props.sidebarOpen) : uncontrolledOpen.value,
);

const sidebarWidth = ref(0);
const sidebarId = ref<string | undefined>(undefined);

const setOpen = (next: boolean) => {
  if (!controlled.value) uncontrolledOpen.value = next;
  emit("sidebarOpenChange", next);
};

const setSidebarWidth = (width: number) => {
  if (width <= 0) return;
  if (Math.abs(sidebarWidth.value - width) < 1) return;
  sidebarWidth.value = width;
};

provide(
  appShellSidebarKey,
  reactive<import("./app-shell-context").AppShellSidebarContextValue>({
    get collapsible() {
      return props.sidebarCollapsible;
    },
    get open() {
      return open.value;
    },
    setOpen,
    get sidebarId() {
      return sidebarId.value;
    },
    setSidebarId: (id: string | undefined) => {
      sidebarId.value = id;
    },
    get sidebarWidth() {
      return sidebarWidth.value;
    },
    setSidebarWidth,
    toggle: () => setOpen(!open.value),
  }),
);

const rootClass = computed(() =>
  appShell().root({ className: cn("group/app-shell", attrs.class as string) }),
);

const rootStyle = computed<StyleValue>(() => {
  const base = normalizeStyle(attrs.style);
  if (!props.sidebarCollapsible) return base;
  const width = { "--app-shell-sidebar-width": `${sidebarWidth.value}px` };
  if (Array.isArray(base)) return [...base, width];
  return base && typeof base === "object" ? { ...base, ...width } : width;
});
</script>

<template>
  <div
    data-slot="app-shell-root"
    :data-state="sidebarCollapsible ? (open ? 'expanded' : 'collapsed') : undefined"
    :class="rootClass"
    :style="rootStyle"
    v-bind="{ ...attrs, class: undefined, style: undefined }"
  >
    <slot />
  </div>
</template>
