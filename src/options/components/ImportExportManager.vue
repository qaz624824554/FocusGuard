<template>
  <div class="import-export">
    <div class="action-row">
      <button class="btn btn-primary" @click="openExportDialog">导出规则组</button>
      <button class="btn btn-primary" @click="triggerImport">导入规则组</button>
      <input
        ref="fileInput"
        type="file"
        accept=".json"
        style="display: none"
        @change="handleFileSelected"
      />
    </div>

    <!-- 导出选择弹窗 -->
    <div v-if="showExportDialog" class="modal-overlay" @click.self="showExportDialog = false">
      <div class="modal">
        <h3 class="modal-title">选择要导出的规则组</h3>
        <div class="select-all-row">
          <label class="checkbox-label">
            <input type="checkbox" :checked="isAllSelected" @change="toggleSelectAll" />
            <span>{{ isAllSelected ? '取消全选' : '全选' }}</span>
          </label>
        </div>
        <ul class="checkbox-list">
          <li v-for="group in allGroups" :key="group.id" class="checkbox-item">
            <label class="checkbox-label">
              <input
                type="checkbox"
                :checked="exportSelected.includes(group.id)"
                @change="toggleExportItem(group.id)"
              />
              <span>{{ group.name }}</span>
              <span class="checkbox-meta">{{ dayTypeLabel(group.dayType) }} · {{ group.sites.length }} 个网站 · {{ group.timeRules.length }} 个时间段</span>
            </label>
          </li>
        </ul>
        <p v-if="exportError" class="error-msg">{{ exportError }}</p>
        <div class="modal-actions">
          <button class="btn btn-cancel" @click="showExportDialog = false">取消</button>
          <button class="btn btn-primary" @click="handleExport">导出</button>
        </div>
      </div>
    </div>

    <!-- 导入冲突处理弹窗 -->
    <div v-if="showConflictDialog" class="modal-overlay">
      <div class="modal">
        <h3 class="modal-title">导入冲突处理</h3>
        <p class="modal-desc">以下规则组与已有规则组重名，请选择处理方式：</p>
        <ul class="conflict-list">
          <li v-for="item in conflicts" :key="item.importGroup.name" class="conflict-item">
            <div class="conflict-name">{{ item.importGroup.name }}</div>
            <div class="conflict-actions">
              <label class="radio-label">
                <input
                  type="radio"
                  :name="'conflict-' + item.importGroup.name"
                  value="overwrite"
                  v-model="item.action"
                />
                <span>覆盖</span>
              </label>
              <label class="radio-label">
                <input
                  type="radio"
                  :name="'conflict-' + item.importGroup.name"
                  value="skip"
                  v-model="item.action"
                />
                <span>跳过</span>
              </label>
            </div>
          </li>
        </ul>
        <div class="modal-actions">
          <button class="btn btn-cancel" @click="showConflictDialog = false">取消</button>
          <button class="btn btn-primary" @click="handleConflictResolved">确认导入</button>
        </div>
      </div>
    </div>

    <!-- 导入成功提示 -->
    <div v-if="importResult" class="import-result">
      {{ importResult }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { getRuleGroups, importRuleGroups } from '../../storage/index.js'

const emit = defineEmits(['imported'])

const fileInput = ref(null)
const allGroups = ref([])
const showExportDialog = ref(false)
const exportSelected = ref([])
const exportError = ref('')

const showConflictDialog = ref(false)
const conflicts = ref([])
const pendingImportGroups = ref([])
const importResult = ref('')

const isAllSelected = computed(() => {
  return allGroups.value.length > 0 && exportSelected.value.length === allGroups.value.length
})

function dayTypeLabel(type) {
  const labels = { all: '每天', workday: '仅工作日', holiday: '仅节假日' }
  return labels[type] || '每天'
}

// ===== 导出 =====

async function openExportDialog() {
  allGroups.value = await getRuleGroups()
  if (allGroups.value.length === 0) {
    exportError.value = '暂无规则组可导出'
    showExportDialog.value = true
    return
  }
  exportSelected.value = allGroups.value.map((g) => g.id)
  exportError.value = ''
  showExportDialog.value = true
}

function toggleSelectAll() {
  if (isAllSelected.value) {
    exportSelected.value = []
  } else {
    exportSelected.value = allGroups.value.map((g) => g.id)
  }
}

function toggleExportItem(id) {
  const idx = exportSelected.value.indexOf(id)
  if (idx >= 0) {
    exportSelected.value.splice(idx, 1)
  } else {
    exportSelected.value.push(id)
  }
}

function handleExport() {
  exportError.value = ''
  if (exportSelected.value.length === 0) {
    exportError.value = '请至少选择一个规则组'
    return
  }

  const selected = allGroups.value.filter((g) => exportSelected.value.includes(g.id))
  // 导出时去掉内部 id 和 createdAt，保持干净
  const exportData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    ruleGroups: selected.map(({ name, dayType, sites, timeRules }) => ({
      name,
      dayType,
      sites: sites.map(({ domain, path, params }) => ({ domain, path, params })),
      timeRules: timeRules.map(({ startTime, endTime }) => ({ startTime, endTime }))
    }))
  }

  const now = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  const filename = `FocusGuard_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.json`

  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)

  showExportDialog.value = false
}

// ===== 导入 =====

function triggerImport() {
  importResult.value = ''
  fileInput.value.value = ''
  fileInput.value.click()
}

async function handleFileSelected(e) {
  const file = e.target.files[0]
  if (!file) return

  let data
  try {
    const text = await file.text()
    data = JSON.parse(text)
  } catch {
    importResult.value = '文件格式错误，请选择有效的 JSON 文件'
    return
  }

  if (!data.ruleGroups || !Array.isArray(data.ruleGroups) || data.ruleGroups.length === 0) {
    importResult.value = '文件中未找到有效的规则组数据'
    return
  }

  // 校验每个规则组的基本结构
  for (const g of data.ruleGroups) {
    if (!g.name || !g.dayType || !Array.isArray(g.sites) || !Array.isArray(g.timeRules)) {
      importResult.value = '文件中规则组数据格式不正确'
      return
    }
  }

  const existing = await getRuleGroups()
  const existingNames = new Map(existing.map((g) => [g.name, g]))

  // 检测重名冲突
  const conflictList = []
  const noConflictGroups = []

  for (const g of data.ruleGroups) {
    if (existingNames.has(g.name)) {
      conflictList.push({
        importGroup: g,
        existingGroup: existingNames.get(g.name),
        action: 'overwrite'
      })
    } else {
      noConflictGroups.push(g)
    }
  }

  pendingImportGroups.value = noConflictGroups

  if (conflictList.length > 0) {
    conflicts.value = conflictList
    showConflictDialog.value = true
  } else {
    // 无冲突，直接导入
    await doImport(noConflictGroups, [])
  }
}

async function handleConflictResolved() {
  const overwriteIds = []
  const groupsToImport = [...pendingImportGroups.value]

  for (const item of conflicts.value) {
    if (item.action === 'overwrite') {
      overwriteIds.push(item.existingGroup.id)
      groupsToImport.push(item.importGroup)
    }
    // skip 的不添加
  }

  showConflictDialog.value = false
  await doImport(groupsToImport, overwriteIds)
}

async function doImport(groups, overwriteIds) {
  if (groups.length === 0) {
    importResult.value = '没有需要导入的规则组'
    return
  }

  await importRuleGroups(groups, overwriteIds)
  importResult.value = `成功导入 ${groups.length} 个规则组`
  emit('imported')

  // 3 秒后清除提示
  setTimeout(() => {
    importResult.value = ''
  }, 3000)
}
</script>

<style scoped>
.action-row {
  display: flex;
  gap: 8px;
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
  width: 460px;
  max-width: 90vw;
  max-height: 80vh;
  overflow-y: auto;
  box-shadow: var(--shadow-modal);
}

.modal-title {
  font-size: 16px;
  margin-bottom: 12px;
}

.modal-desc {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-bottom: 12px;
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

/* 复选框列表 */
.select-all-row {
  padding-bottom: 8px;
  margin-bottom: 8px;
  border-bottom: 1px solid var(--color-border);
}

.checkbox-list {
  list-style: none;
  max-height: 300px;
  overflow-y: auto;
}

.checkbox-item {
  padding: 8px 0;
  border-bottom: 1px solid var(--color-border);
}

.checkbox-item:last-child {
  border-bottom: none;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  font-size: 14px;
}

.checkbox-meta {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin-left: auto;
}

/* 冲突列表 */
.conflict-list {
  list-style: none;
}

.conflict-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid var(--color-border);
}

.conflict-item:last-child {
  border-bottom: none;
}

.conflict-name {
  font-size: 14px;
  font-weight: 500;
}

.conflict-actions {
  display: flex;
  gap: 12px;
}

.radio-label {
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  font-size: 13px;
}

/* 导入结果提示 */
.import-result {
  margin-top: 8px;
  font-size: 13px;
  color: var(--color-success);
}

.error-msg {
  color: var(--color-danger);
  font-size: 13px;
  margin-top: 8px;
}
</style>
