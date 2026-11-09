<script setup lang="ts">
import { save } from '../utils/result';

const title = 'Counter';

function spin(): void {
  while (true) {
    save(1);
  }
}
</script>

<template>
  <button type="button" @click="spin">
    {{ title }}
  </button>
</template>
