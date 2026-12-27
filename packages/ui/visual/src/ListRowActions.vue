<script setup lang="ts">
import { Archive, DoorOpen, Link, Trash2 } from "lucide-vue-next";
import { ListRow, ListRowBody, ListRowGroup, ListRowIcon, ListRowTitle } from "../../src";
</script>

<template>
  <div class="w-full max-w-sm">
    <ListRowGroup>
      <ListRow variant="plain" action>
        <ListRowIcon><Link /></ListRowIcon>
        <ListRowBody>
          <ListRowTitle>Copy link</ListRowTitle>
        </ListRowBody>
      </ListRow>
      <ListRow variant="plain" action value="archive">
        <ListRowIcon><Archive /></ListRowIcon>
        <ListRowBody>
          <ListRowTitle>Archive channel</ListRowTitle>
        </ListRowBody>
      </ListRow>
      <ListRow variant="plain" action value="leave">
        <ListRowIcon><DoorOpen /></ListRowIcon>
        <ListRowBody>
          <ListRowTitle>Leave channel</ListRowTitle>
        </ListRowBody>
      </ListRow>
      <ListRow variant="plain" action tone="danger" value="delete">
        <ListRowIcon><Trash2 /></ListRowIcon>
        <ListRowBody>
          <ListRowTitle>Delete channel</ListRowTitle>
        </ListRowBody>
      </ListRow>
    </ListRowGroup>
  </div>
</template>
