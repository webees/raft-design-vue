<script setup lang="ts">
import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogFooterNote,
  DialogHeader,
  DialogTitle,
  helperText,
} from "../../src";
import ModalFrame from "./ModalFrame.vue";

const audience = helperText("Mina, Oscar and Lagoon get access to every public channel in Acme.", {
  why: "audience",
  about: "member",
});
const billing = helperText("You'll be billed $8 for each new member.", {
  why: "consequence",
  about: "billing",
});
const contentClass = "relative top-auto left-auto z-0 w-full translate-x-0 translate-y-0";
</script>

<template>
  <ModalFrame v-slot="{ portalEl }">
    <Dialog :open="true" :modal="false">
      <DialogContent
        size="lg"
        :overlay="false"
        :initial-focus="false"
        :final-focus="false"
        :portal-props="{
          to: portalEl,
          className: 'flex w-full min-w-0 justify-center',
        }"
        :class="contentClass"
      >
        <DialogHeader>
          <DialogTitle>Add 3 members?</DialogTitle>
          <DialogClose />
        </DialogHeader>
        <DialogBody>
          <DialogDescription>
            <component :is="audience" />
          </DialogDescription>
        </DialogBody>
        <DialogFooter>
          <DialogFooterNote>
            <component :is="billing" />
          </DialogFooterNote>
          <DialogClose as-child>
            <Button variant="ghost" size="lg">Cancel</Button>
          </DialogClose>
          <Button variant="primary" size="lg">Add members</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </ModalFrame>
</template>
