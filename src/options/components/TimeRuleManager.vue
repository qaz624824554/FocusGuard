<template>
  <div class="card time-rule-manager">
    <h2 class="section-title">屏蔽时间段</h2>
    <p class="section-desc">设置屏蔽生效的时间段，可添加多个，每天统一生效</p>

    <div class="input-row">
      <div class="time-inputs">
        <input v-model="startTime" class="input input-time" type="time" />
        <span class="time-separator">至</span>
        <input v-model="endTime" class="input input-time" type="time" />
      </div>
      <button class="btn btn-primary" @click="handleAdd">添加</button>
    </div>

    <p v-if="errorMsg" class="error-msg">{{ errorMsg }}</p>

    <div v-if="rules.length === 0" class="empty-tip">
      暂无屏蔽时间段，请在上方添加
    </div>

    <ul v-else class="rule-list">
      <li v-for="rule in rules" :key="rule.id" class="rule-item">
        <span class="rule-time">{{ rule.startTime }} — {{ rule.endTime }}</span>
        <button class="btn btn-danger btn-sm" @click="handleRemove(rule.id)">删除</button>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getTimeRules, addTimeRule, removeTimeRule } from '../../storage/index.js'

const rules = ref([])
const startTime = ref('09:00')
const endTime = ref('12:00')
const errorMsg = ref('')

onMounted(async () => {
  rules.value = await getTimeRules()
})

async function handleAdd() {
  errorMsg.value = ''

  if (!startTime.value || !endTime.value) {
    errorMsg.value = '请选择开始和结束时间'
    return
  }

  if (startTime.value >= endTime.value) {
    errorMsg.value = '结束时间必须晚于开始时间'
    return
  }

  const rule = await addTimeRule(startTime.value, endTime.value)
  rules.value.push(rule)
}

async function handleRemove(id) {
  await removeTimeRule(id)
  rules.value = rules.value.filter((r) => r.id !== id)
}
</script>

<style scoped>
.section-title {
  font-size: 18px;
  margin-bottom: 4px;
}

.section-desc {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-bottom: 16px;
}

.input-row {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}

.time-inputs {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
}

.input-time {
  width: 120px;
}

.time-separator {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.error-msg {
  color: var(--color-danger);
  font-size: 13px;
  margin-bottom: 8px;
}

.empty-tip {
  color: var(--color-text-secondary);
  font-size: 14px;
  text-align: center;
  padding: 24px 0;
}

.rule-list {
  list-style: none;
}

.rule-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid var(--color-border);
}

.rule-item:last-child {
  border-bottom: none;
}

.rule-time {
  font-size: 15px;
  font-family: monospace;
  font-weight: 500;
}
</style>
