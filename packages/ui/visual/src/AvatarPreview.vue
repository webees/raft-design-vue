<script setup lang="ts">
import { Avatar, AvatarBadge } from "../../src/components/avatar";
import { Status } from "../../src/components/status";
</script>

<template>
  <Avatar size="lg" type="agent">
    <AvatarBadge as-child>
      <Status aria-hidden="true" variant="success" />
    </AvatarBadge>
  </Avatar>
</template>
