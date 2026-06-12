<template>
  <div class="app-container">
    <NuxtRouteAnnouncer />
    <NuxtPage />
  </div>
</template>

<style>
@import '@/assets/css/main.css';

.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
</style>
