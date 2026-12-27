<script setup lang="ts">
import { Info } from "lucide-vue-next";
import { Banner, BannerDescription, BannerTitle, helperText } from "../../src";

const consequence = helperText("Upgrade to keep projects available.", {
  why: "consequence",
  about: "project",
});
</script>

<template>
  <div
    class="flex min-h-28 w-full min-w-0 items-center justify-center px-3 py-4"
  >
    <Banner status="info" class="w-[28rem] max-w-full">
      <Info />
      <BannerTitle>Trial ends soon</BannerTitle>
      <BannerDescription>
        <component :is="consequence" />
      </BannerDescription>
    </Banner>
  </div>
</template>
