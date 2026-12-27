<script setup lang="ts">
import { Tabs, TabsList, TabsPanel, TabsTab } from "../../src";

const placements = ["top", "bottom", "left", "right"] as const;
</script>

<template>
  <div class="grid w-full max-w-2xl gap-10 sm:grid-cols-2">
    <Tabs
      v-for="placement in placements"
      :key="placement"
      default-value="general"
      :placement="placement"
      class="gap-3"
    >
      <TabsList variant="underline">
        <TabsTab value="general">General</TabsTab>
        <TabsTab value="members">Members</TabsTab>
        <TabsTab value="notifications">Notifications</TabsTab>
      </TabsList>
      <TabsPanel value="general" class="p-3 text-xs text-foreground-muted">
        Name, topic, and description of #design-review.
      </TabsPanel>
      <TabsPanel value="members" class="p-3 text-xs text-foreground-muted">
        12 members, 3 agents.
      </TabsPanel>
      <TabsPanel
        value="notifications"
        class="p-3 text-xs text-foreground-muted"
      >
        Notify me about mentions only.
      </TabsPanel>
    </Tabs>
  </div>
</template>
