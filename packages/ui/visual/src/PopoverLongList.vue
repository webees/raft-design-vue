<script setup lang="ts">
import { X } from "lucide-vue-next";
import {
  Avatar,
  AvatarFallback,
  Button,
  Popover,
  PopoverBody,
  PopoverClose,
  PopoverContent,
  PopoverHeader,
  PopoverSeparator,
  PopoverTitle,
  PopoverTrigger,
} from "../../src";

const boxEl = ref<HTMLElement | null>(null);
const readers = [
  ["Martin", "2m ago"],
  ["Bugen", "5m ago"],
  ["Wug", "12m ago"],
  ["Atlas", "20m ago"],
  ["Niko", "34m ago"],
  ["Lagoon", "1h ago"],
  ["Artea", "1h ago"],
  ["Scout", "2h ago"],
  ["Hasaki", "3h ago"],
  ["Maple", "3h ago"],
  ["Jasper", "4h ago"],
  ["Pika", "5h ago"],
  ["Ottie", "6h ago"],
  ["Noel", "Yesterday"],
  ["Sprout", "Yesterday"],
  ["Kirby", "2 days ago"],
] as const;
</script>

<template>
  <div
    class="flex min-h-28 w-full min-w-0 items-center justify-center px-3 py-4"
  >
    <div
      ref="boxEl"
      class="relative flex size-80 items-start justify-center pt-4"
    >
      <Popover v-if="boxEl" :open="true">
        <PopoverTrigger as-child>
          <Button variant="outline">Read by 16</Button>
        </PopoverTrigger>
        <PopoverContent
          class="w-72"
          aria-label="Read by"
          :collision-boundary="boxEl"
          :collision-padding="0"
          :initial-focus="false"
          :final-focus="false"
          :container="boxEl"
        >
          <PopoverHeader>
            <PopoverTitle>Read by 16</PopoverTitle>
            <PopoverClose aria-label="Close"><X /></PopoverClose>
          </PopoverHeader>
          <PopoverSeparator />
          <PopoverBody role="region" aria-label="Readers">
            <ul class="m-0 flex flex-col gap-3 p-0">
              <li
                v-for="[name, when] in readers"
                :key="name"
                class="flex items-center gap-2.5 text-callout"
              >
                <Avatar size="xs" type="human">
                  <AvatarFallback>{{ name[0] }}</AvatarFallback>
                </Avatar>
                <span class="min-w-0 flex-1 truncate font-semibold">
                  {{ name }}
                </span>
                <span class="text-footnote text-foreground-hint">
                  {{ when }}
                </span>
              </li>
            </ul>
          </PopoverBody>
        </PopoverContent>
      </Popover>
    </div>
  </div>
</template>
