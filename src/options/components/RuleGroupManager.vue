<template>
  <div class="rule-group-manager">
    <div class="section-header">
      <div>
        <h2 class="section-title">屏蔽规则组</h2>
        <p class="section-desc">每个规则组包含独立的网站列表和时间段，可设置生效日类型</p>
      </div>
      <button class="btn btn-primary" @click="showAddGroup = true">新建规则组</button>
    </div>

    <!-- 新建规则组弹框 -->
    <div v-if="showAddGroup" class="modal-overlay" @click.self="showAddGroup = false">
      <div class="modal">
        <h3 class="modal-title">新建规则组</h3>
        <div class="form-group">
          <label class="form-label">规则组名称</label>
          <input
            v-model="newGroupName"
            class="input input-full"
            type="text"
            placeholder="如：工作时间屏蔽"
            @keyup.enter="handleAddGroup"
          />
        </div>
        <div class="form-group">
          <label class="form-label">生效日类型</label>
          <select v-model="newGroupDayType" class="input input-full">
            <option value="all">每天</option>
            <option value="workday">仅工作日</option>
            <option value="holiday">仅节假日</option>
          </select>
        </div>
        <p v-if="addGroupError" class="error-msg">{{ addGroupError }}</p>
        <div class="modal-actions">
          <button class="btn btn-cancel" @click="showAddGroup = false">取消</button>
          <button class="btn btn-primary" @click="handleAddGroup">创建</button>
        </div>
      </div>
    </div>

    <!-- 规则组列表 -->
    <div v-if="groups.length === 0" class="empty-tip">
      暂无规则组，请点击上方按钮新建
    </div>

    <div v-for="group in groups" :key="group.id" class="card group-card">
      <div class="group-header">
        <div class="group-info">
          <h3 class="group-name">{{ group.name }}</h3>
          <span class="group-day-type">{{ dayTypeLabel(group.dayType) }}</span>
        </div>
        <div class="group-actions">
          <select
            :value="group.dayType"
            class="input input-sm"
            @change="handleDayTypeChange(group.id, $event.target.value)"
          >
            <option value="all">每天</option>
            <option value="workday">仅工作日</option>
            <option value="holiday">仅节假日</option>
          </select>
          <button class="btn btn-danger btn-sm" @click="handleRemoveGroup(group.id)">删除规则组</button>
        </div>
      </div>

      <!-- 网站列表 -->
      <div class="sub-section">
        <h4 class="sub-title">屏蔽网站</h4>
        <div class="input-row">
          <input
            v-model="siteInputs[group.id]"
            class="input input-url"
            type="text"
            placeholder="输入网址，如 bilibili.com 或 example.com/search?q=test"
            @keyup.enter="handleAddSite(group.id)"
          />
          <button class="btn btn-primary btn-sm" @click="handleAddSite(group.id)">添加</button>
        </div>
        <p v-if="siteErrors[group.id]" class="error-msg">{{ siteErrors[group.id] }}</p>

        <div v-if="group.sites.length === 0" class="empty-tip-sm">暂无屏蔽网站</div>
        <ul v-else class="item-list">
          <li v-for="site in group.sites" :key="site.id" class="item-row">
            <span class="item-text monospace">{{ formatSite(site) }}</span>
            <button class="btn btn-danger btn-sm" @click="handleRemoveSite(group.id, site.id)">删除</button>
          </li>
        </ul>
      </div>

      <!-- 时间段列表 -->
      <div class="sub-section">
        <h4 class="sub-title">屏蔽时间段</h4>
        <div class="input-row">
          <div class="time-inputs">
            <input
              :value="timeInputs[group.id]?.start || '09:00'"
              class="input input-time"
              type="time"
              @input="setTimeInput(group.id, 'start', $event.target.value)"
            />
            <span class="time-separator">至</span>
            <input
              :value="timeInputs[group.id]?.end || '12:00'"
              class="input input-time"
              type="time"
              @input="setTimeInput(group.id, 'end', $event.target.value)"
            />
          </div>
          <button class="btn btn-primary btn-sm" @click="handleAddTimeRule(group.id)">添加</button>
        </div>
        <p v-if="timeErrors[group.id]" class="error-msg">{{ timeErrors[group.id] }}</p>

        <div v-if="group.timeRules.length === 0" class="empty-tip-sm">暂无屏蔽时间段</div>
        <ul v-else class="item-list">
          <li v-for="rule in group.timeRules" :key="rule.id" class="item-row">
            <span class="item-text monospace">{{ rule.startTime }} — {{ rule.endTime }}</span>
            <button class="btn btn-danger btn-sm" @click="handleRemoveTimeRule(group.id, rule.id)">删除</button>
          </li>
        </ul>
      </div>
    </div>

    <!-- 确认弹窗 -->
    <ConfirmDialog
      :visible="confirmVisible"
      :title="confirmTitle"
      :message="confirmMessage"
      @confirm="onConfirm"
      @cancel="onCancel"
    />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import {
  getRuleGroups,
  addRuleGroup,
  removeRuleGroup,
  updateRuleGroup,
  addSiteToGroup,
  removeSiteFromGroup,
  addTimeRuleToGroup,
  removeTimeRuleFromGroup
} from '../../storage/index.js'
import { parseUrl, formatSiteDisplay } from '../../utils/domain.js'
import ConfirmDialog from './ConfirmDialog.vue'

const groups = ref([])
const showAddGroup = ref(false)

// 确认弹窗状态
const confirmVisible = ref(false)
const confirmTitle = ref('')
const confirmMessage = ref('')
let confirmCallback = null

function showConfirm(title, message) {
  return new Promise((resolve) => {
    confirmTitle.value = title
    confirmMessage.value = message
    confirmCallback = resolve
    confirmVisible.value = true
  })
}

function onConfirm() {
  confirmVisible.value = false
  if (confirmCallback) confirmCallback(true)
}

function onCancel() {
  confirmVisible.value = false
  if (confirmCallback) confirmCallback(false)
}
const newGroupName = ref('')
const newGroupDayType = ref('all')
const addGroupError = ref('')

// 每个规则组的输入状态
const siteInputs = reactive({})
const siteErrors = reactive({})
const timeInputs = reactive({})
const timeErrors = reactive({})

async function refreshGroups() {
  groups.value = await getRuleGroups()
  for (const group of groups.value) {
    if (!timeInputs[group.id]) {
      timeInputs[group.id] = { start: '09:00', end: '12:00' }
    }
  }
}

defineExpose({ refreshGroups })

onMounted(() => {
  refreshGroups()
})

function dayTypeLabel(type) {
  const labels = { all: '每天', workday: '仅工作日', holiday: '仅节假日' }
  return labels[type] || '每天'
}

function formatSite(site) {
  return formatSiteDisplay(site)
}

function setTimeInput(groupId, field, value) {
  if (!timeInputs[groupId]) {
    timeInputs[groupId] = { start: '09:00', end: '12:00' }
  }
  timeInputs[groupId][field] = value
}

// ===== 规则组操作 =====

async function handleAddGroup() {
  addGroupError.value = ''
  const name = newGroupName.value.trim()
  if (!name) {
    addGroupError.value = '请输入规则组名称'
    return
  }

  const group = await addRuleGroup(name, newGroupDayType.value)
  groups.value.push(group)
  timeInputs[group.id] = { start: '09:00', end: '12:00' }
  newGroupName.value = ''
  newGroupDayType.value = 'all'
  showAddGroup.value = false
}

async function handleRemoveGroup(groupId) {
  const group = groups.value.find((g) => g.id === groupId)
  const confirmed = await showConfirm('删除规则组', `确定要删除规则组「${group?.name}」吗？该操作不可恢复。`)
  if (!confirmed) return
  await removeRuleGroup(groupId)
  groups.value = groups.value.filter((g) => g.id !== groupId)
}

async function handleDayTypeChange(groupId, dayType) {
  await updateRuleGroup(groupId, { dayType })
  const group = groups.value.find((g) => g.id === groupId)
  if (group) group.dayType = dayType
}

// ===== 网站操作 =====

async function handleAddSite(groupId) {
  siteErrors[groupId] = ''
  const raw = (siteInputs[groupId] || '').trim()
  if (!raw) return

  const parsed = parseUrl(raw)
  if (!parsed || !parsed.domain.includes('.')) {
    siteErrors[groupId] = '请输入有效的网址，如 bilibili.com'
    return
  }

  const group = groups.value.find((g) => g.id === groupId)
  // 检查是否已存在完全相同的规则
  const duplicate = group.sites.some(
    (s) =>
      s.domain === parsed.domain &&
      s.path === parsed.path &&
      JSON.stringify(s.params) === JSON.stringify(parsed.params)
  )
  if (duplicate) {
    siteErrors[groupId] = '该规则已存在'
    return
  }

  const site = await addSiteToGroup(groupId, parsed)
  group.sites.push(site)
  siteInputs[groupId] = ''
}

async function handleRemoveSite(groupId, siteId) {
  const group = groups.value.find((g) => g.id === groupId)
  const site = group?.sites.find((s) => s.id === siteId)
  const confirmed = await showConfirm('删除网站', `确定要删除屏蔽网站「${formatSite(site)}」吗？`)
  if (!confirmed) return
  await removeSiteFromGroup(groupId, siteId)
  if (group) {
    group.sites = group.sites.filter((s) => s.id !== siteId)
  }
}

// ===== 时间段操作 =====

async function handleAddTimeRule(groupId) {
  timeErrors[groupId] = ''
  const input = timeInputs[groupId] || { start: '09:00', end: '12:00' }

  if (!input.start || !input.end) {
    timeErrors[groupId] = '请选择开始和结束时间'
    return
  }

  if (input.start >= input.end) {
    timeErrors[groupId] = '结束时间必须晚于开始时间'
    return
  }

  const rule = await addTimeRuleToGroup(groupId, input.start, input.end)
  const group = groups.value.find((g) => g.id === groupId)
  if (group) {
    group.timeRules.push(rule)
  }
}

async function handleRemoveTimeRule(groupId, ruleId) {
  const group = groups.value.find((g) => g.id === groupId)
  const rule = group?.timeRules.find((r) => r.id === ruleId)
  const confirmed = await showConfirm('删除时间段', `确定要删除时间段「${rule?.startTime} — ${rule?.endTime}」吗？`)
  if (!confirmed) return
  await removeTimeRuleFromGroup(groupId, ruleId)
  if (group) {
    group.timeRules = group.timeRules.filter((r) => r.id !== ruleId)
  }
}
</script>

<style scoped>
.section-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 16px;
}

.section-title {
  font-size: 18px;
  margin-bottom: 4px;
}

.section-desc {
  font-size: 13px;
  color: var(--color-text-secondary);
}

.group-card {
  margin-bottom: 16px;
}

.group-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--color-border);
}

.group-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.group-name {
  font-size: 16px;
  font-weight: 600;
}

.group-day-type {
  font-size: 12px;
  padding: 2px 8px;
  border-radius: var(--radius-sm);
  background-color: var(--color-bg-secondary);
  color: var(--color-text-secondary);
}

.group-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.input-sm {
  padding: 4px 8px;
  font-size: 12px;
}

.sub-section {
  margin-bottom: 16px;
}

.sub-section:last-child {
  margin-bottom: 0;
}

.sub-title {
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 8px;
  color: var(--color-text-secondary);
}

.input-row {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 8px;
}

.input-url {
  flex: 1;
}

.input-full {
  width: 100%;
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
  padding: 40px 0;
}

.empty-tip-sm {
  color: var(--color-text-secondary);
  font-size: 13px;
  text-align: center;
  padding: 12px 0;
}

.item-list {
  list-style: none;
}

.item-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid var(--color-border);
}

.item-row:last-child {
  border-bottom: none;
}

.item-text {
  font-size: 14px;
}

.monospace {
  font-family: monospace;
}

/* 弹框样式 */
.modal-overlay {
  position: fixed;
  inset: 0;
  background-color: var(--color-modal-overlay);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal {
  background-color: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 24px;
  width: 400px;
  max-width: 90vw;
  box-shadow: var(--shadow-modal);
}

.modal-title {
  font-size: 16px;
  margin-bottom: 16px;
}

.form-group {
  margin-bottom: 12px;
}

.form-label {
  display: block;
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-bottom: 4px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 16px;
}

.btn-cancel {
  background-color: var(--color-bg-secondary);
  color: var(--color-text);
}

.btn-cancel:hover {
  opacity: 0.8;
}
</style>
