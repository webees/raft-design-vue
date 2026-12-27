<script setup lang="ts">
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogBody,
  AlertDialogCancel,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "../../src/components/alert-dialog";
import ModalFrame from "./ModalFrame.vue";

const contentClass = "relative top-auto left-auto z-0 w-full translate-x-0 translate-y-0";
</script>

<template>
  <ModalFrame v-slot="{ portalEl }">
    <AlertDialog :open="true" :modal="false">
      <AlertDialogContent
        :overlay="false"
        :initial-focus="false"
        :final-focus="false"
        :portal-props="{
          to: portalEl,
          className: 'flex w-full min-w-0 justify-center',
        }"
        :class="contentClass"
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Delete task?</AlertDialogTitle>
          <AlertDialogClose />
        </AlertDialogHeader>
        <AlertDialogBody>
          <p class="m-0 text-sm leading-5 text-foreground/60">
            Delete task
            <strong class="font-bold text-foreground">#42</strong>{{ " " }}
            <strong class="font-bold text-foreground">"Review dialog migration"</strong>? This cannot be undone.
          </p>
        </AlertDialogBody>
        <AlertDialogFooter>
          <AlertDialogCancel size="md">Cancel</AlertDialogCancel>
          <AlertDialogAction variant="danger" size="md">
            Delete task
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </ModalFrame>
</template>
