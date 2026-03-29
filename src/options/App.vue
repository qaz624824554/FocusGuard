<template>
  <div class="app-container">
    <header class="app-header">
      <h1 class="app-title">FocusGuard</h1>
      <p class="app-subtitle">专注守卫 — 屏蔽干扰，保持专注</p>
    </header>

    <main class="app-main">
      <FeatureToggle />
      <BlacklistManager />
      <TimeRuleManager />
    </main>
  </div>
</template>

<script setup>
import BlacklistManager from './components/BlacklistManager.vue'
import TimeRuleManager from './components/TimeRuleManager.vue'
import FeatureToggle from './components/FeatureToggle.vue'
</script>

<style scoped>
.app-container {
  max-width: 640px;
  margin: 0 auto;
  padding: 32px 24px;
}

.app-header {
  text-align: center;
  margin-bottom: 32px;
}

.app-title {
  font-size: 28px;
  color: var(--color-primary);
  margin-bottom: 4px;
}

.app-subtitle {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.app-main {
  display: flex;
  flex-direction: column;
  gap: 24px;
}
</style>
