<script setup lang="ts">
import { Bell, Moon } from "lucide-vue-next";
import {
  ListRow,
  ListRowBody,
  ListRowChevron,
  ListRowDescription,
  ListRowGroup,
  ListRowIcon,
  ListRowTitle,
  ListRowValue,
  Switch,
} from "../../src";
</script>

<template>
  <ListRowGroup class="w-full max-w-sm">
    <ListRow variant="plain">
      <ListRowIcon><Moon /></ListRowIcon>
      <ListRowBody>
        <ListRowTitle>Appearance</ListRowTitle>
      </ListRowBody>
      <ListRowValue>System</ListRowValue>
      <ListRowChevron />
    </ListRow>
    <ListRow variant="plain" :interactive="false">
      <ListRowIcon><Bell /></ListRowIcon>
      <ListRowBody>
        <ListRowTitle id="list-row-agents-merge">
          Agents can merge to main
        </ListRowTitle>
        <ListRowDescription wrap>
          Off: a person approves every merge.
        </ListRowDescription>
      </ListRowBody>
      <Switch :model-value="false" aria-labelledby="list-row-agents-merge" />
    </ListRow>
  </ListRowGroup>
</template>
