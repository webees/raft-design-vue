<script setup lang="ts">
import { ListRow, ListRowBody, ListRowGroup, ListRowTitle, Switch } from "../../src";
</script>

<template>
  <ListRowGroup class="w-full max-w-sm">
    <ListRow variant="plain" :interactive="false">
      <ListRowBody>
        <ListRowTitle id="switch-states-off">Off</ListRowTitle>
      </ListRowBody>
      <Switch :model-value="false" aria-labelledby="switch-states-off" />
    </ListRow>
    <ListRow variant="plain" :interactive="false">
      <ListRowBody>
        <ListRowTitle id="switch-states-on">On</ListRowTitle>
      </ListRowBody>
      <Switch :model-value="true" aria-labelledby="switch-states-on" />
    </ListRow>
    <ListRow variant="plain" :interactive="false">
      <ListRowBody>
        <ListRowTitle id="switch-states-disabled-off">
          Disabled, off
        </ListRowTitle>
      </ListRowBody>
      <Switch
        :model-value="false"
        disabled
        aria-labelledby="switch-states-disabled-off"
      />
    </ListRow>
    <ListRow variant="plain" :interactive="false">
      <ListRowBody>
        <ListRowTitle id="switch-states-disabled-on">
          Disabled, on
        </ListRowTitle>
      </ListRowBody>
      <Switch
        :model-value="true"
        disabled
        aria-labelledby="switch-states-disabled-on"
      />
    </ListRow>
  </ListRowGroup>
</template>
