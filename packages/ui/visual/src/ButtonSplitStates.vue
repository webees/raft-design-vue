<script setup lang="ts">
import {
  ButtonSplit,
  ButtonSplitMain,
  ButtonSplitMenu,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../src";
</script>

<template>
  <div
    class="flex min-h-28 w-full min-w-0 items-center justify-center px-6 py-8"
  >
    <div class="flex flex-col items-start gap-4">
      <div class="flex flex-wrap items-center gap-4">
        <ButtonSplit aria-label="Invite people">
          <ButtonSplitMain>Invite</ButtonSplitMain>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <ButtonSplitMenu aria-label="More ways to invite" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>Copy invite link</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </ButtonSplit>
        <ButtonSplit aria-label="Export members">
          <ButtonSplitMain>Export as CSV</ButtonSplitMain>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <ButtonSplitMenu aria-label="More export formats" disabled />
            </DropdownMenuTrigger>
          </DropdownMenu>
        </ButtonSplit>
        <ButtonSplit aria-label="New agent" disabled>
          <ButtonSplitMain variant="primary">Create agent</ButtonSplitMain>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <ButtonSplitMenu
                variant="primary"
                aria-label="More ways to create an agent"
              />
            </DropdownMenuTrigger>
          </DropdownMenu>
        </ButtonSplit>
      </div>
      <p class="min-h-5 text-body text-foreground-muted" aria-live="polite" />
    </div>
  </div>
</template>
