<script setup lang="ts">
const sides = 6;

function roll(): number {
  return Math.floor(Math.random() * sides) + 1;
}
</script>

<template>
  <button type="button" @click="roll">
    Roll
  </button>
</template>
