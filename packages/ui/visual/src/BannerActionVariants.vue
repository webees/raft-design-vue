<script setup lang="ts">
import { h } from "vue";
import { Info, Sparkles, TriangleAlert } from "lucide-vue-next";

import {
  Banner,
  BannerAction,
  BannerDescription,
  BannerTitle,
  Button,
  TextLink,
  helperText,
} from "../../src";

const loadError = helperText("Couldn’t load tasks.", {
  why: "recovery",
  about: "task",
});
const history = helperText(
  h("span", [
    "Older messages come back on Pro. ",
    h(TextLink, { variant: "strong" }, { default: () => "View usage" }),
  ]),
  { why: "recovery", about: "message history" },
);
</script>

<template>
  <div
    class="flex min-h-28 w-full min-w-0 items-center justify-center px-3 py-4"
  >
    <div class="flex w-[48rem] max-w-full flex-col gap-3">
      <Banner status="warning">
        <TriangleAlert />
        <BannerDescription>
          <component :is="loadError" />
        </BannerDescription>
        <BannerAction>
          <Button variant="default" size="md">Retry</Button>
        </BannerAction>
      </Banner>
      <Banner status="info">
        <Sparkles />
        <BannerTitle>Threads now show in the sidebar</BannerTitle>
        <BannerAction>
          <Button variant="ghost" size="md">Dismiss</Button>
          <Button variant="default" size="md">Show me</Button>
        </BannerAction>
      </Banner>
      <Banner status="info">
        <Info />
        <BannerTitle>This channel shows the last 90 days</BannerTitle>
        <BannerDescription>
          <component :is="history" />
        </BannerDescription>
        <BannerAction>
          <Button variant="default" size="md">Upgrade</Button>
        </BannerAction>
      </Banner>
    </div>
  </div>
</template>
