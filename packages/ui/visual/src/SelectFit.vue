<script setup lang="ts">
import {
  ListRow,
  ListRowBody,
  ListRowDescription,
  ListRowGroup,
  ListRowTitle,
  Select,
  SelectContent,
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectList,
  SelectTrigger,
  SelectValue,
} from "../../src";

const reminders = [
  { value: "never", label: "Never" },
  { value: "unread", label: "When unread" },
  { value: "always", label: "Always" },
];
</script>

<template>
  <ListRowGroup class="@container w-full max-w-xl">
    <ListRow
      variant="plain"
      :interactive="false"
      class="@max-lg:flex-wrap"
    >
      <ListRowBody>
        <ListRowTitle id="reminder-title">Unread reminders</ListRowTitle>
        <ListRowDescription id="reminder-description" wrap>
          Sends you an email about messages that are still unread while
          you're away.
        </ListRowDescription>
      </ListRowBody>
      <div class="shrink-0 @max-lg:basis-full">
        <Select
          :items="reminders"
          :value="'never'"
          aria-labelledby="reminder-title"
          aria-describedby="reminder-description"
        >
          <SelectTrigger fit>
            <SelectValue />
            <SelectIcon />
          </SelectTrigger>
          <SelectContent>
            <SelectList>
              <SelectItem
                v-for="option in reminders"
                :key="option.value"
                :value="option.value"
              >
                <SelectItemText>{{ option.label }}</SelectItemText>
                <SelectItemIndicator />
              </SelectItem>
            </SelectList>
          </SelectContent>
        </Select>
      </div>
    </ListRow>
  </ListRowGroup>
</template>
