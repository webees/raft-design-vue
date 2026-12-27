<script setup lang="ts">
import { CalendarDays, Cpu, Gauge, Monitor } from "lucide-vue-next";
import {
  ListRow,
  ListRowAccordion,
  ListRowAccordionItem,
  ListRowAccordionTrigger,
  ListRowBody,
  ListRowChevron,
  ListRowIcon,
  ListRowSubtitle,
  ListRowTitle,
  ListRowValue,
  Status,
} from "../../src";
</script>

<template>
  <ListRowAccordion class="w-full max-w-sm">
    <ListRowAccordionItem value="computer">
      <ListRowAccordionTrigger>
        <ListRowIcon><Monitor /></ListRowIcon>
        <ListRowBody>
          <ListRowTitle>Computer</ListRowTitle>
          <ListRowSubtitle>
            <Status variant="success" aria-label="Online" />
            Martin's MacBook Pro
          </ListRowSubtitle>
        </ListRowBody>
      </ListRowAccordionTrigger>
    </ListRowAccordionItem>
    <ListRowAccordionItem value="runtime">
      <ListRowAccordionTrigger>
        <ListRowIcon><Cpu /></ListRowIcon>
        <ListRowBody>
          <ListRowTitle>Runtime &amp; model</ListRowTitle>
        </ListRowBody>
        <ListRowValue>Claude Code</ListRowValue>
      </ListRowAccordionTrigger>
    </ListRowAccordionItem>
    <ListRow
      variant="plain"
      as="a"
      href="#rows-that-expand-in-place"
    >
      <ListRowIcon><Gauge /></ListRowIcon>
      <ListRowBody>
        <ListRowTitle>Usage</ListRowTitle>
      </ListRowBody>
      <ListRowValue>1.2M tokens · 7d</ListRowValue>
      <ListRowChevron />
    </ListRow>
    <ListRow variant="plain" :interactive="false">
      <ListRowIcon><CalendarDays /></ListRowIcon>
      <ListRowBody>
        <ListRowTitle>Created</ListRowTitle>
      </ListRowBody>
      <ListRowValue>Dec 3, 2026</ListRowValue>
    </ListRow>
  </ListRowAccordion>
</template>
