<template>
  <div class="card feature-toggle">
    <h2 class="section-title">功能开关</h2>
    <p class="section-desc">控制屏蔽功能的全局开关状态</p>

    <div class="toggle-row">
      <span class="status-text">
        当前状态：
        <span :class="enabled ? 'status-on' : 'status-off'">
          {{ enabled ? '已开启' : '已关闭' }}
        </span>
      </span>
      <button
        :class="['btn', enabled ? 'btn-danger' : 'btn-primary']"
        @click="handleToggle"
      >
        {{ enabled ? '关闭屏蔽' : '开启屏蔽' }}
      </button>
    </div>

    <!-- 灵魂拷问弹框 -->
    <div v-if="showModal" class="modal-overlay" @click.self="closeModal">
      <div class="modal">
        <p class="modal-step">第 {{ currentStep }} / 3 步</p>
        <p class="modal-warning">{{ warnings[currentStep - 1] }}</p>
        <div class="modal-input-row">
          <input
            ref="confirmInput"
            v-model="confirmText"
            class="input modal-input"
            type="text"
            :placeholder="'请输入\u201C我知道了\u201D'"
            @keyup.enter="handleConfirm"
          />
        </div>
        <p v-if="confirmError" class="error-msg">请准确输入"我知道了"</p>
        <div class="modal-actions">
          <button class="btn btn-cancel" @click="closeModal">取消</button>
          <button class="btn btn-danger" @click="handleConfirm">确认</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { getSettings, updateSettings } from '../../storage/index.js'

const enabled = ref(true)
const showModal = ref(false)
const currentStep = ref(1)
const confirmText = ref('')
const confirmError = ref(false)
const confirmInput = ref(null)

const warnings = [
  '你确定要放弃专注吗？每一次分心都在消耗你的未来。',
  '你现在的每一分钟，都是别人追不上你的筹码。真的要浪费吗？',
  '最后一次机会：关掉了就没人拦你了，你只能靠自己了。'
]

onMounted(async () => {
  const settings = await getSettings()
  enabled.value = settings.enabled
})

function handleToggle() {
  if (enabled.value) {
    // 关闭需要灵魂拷问
    currentStep.value = 1
    confirmText.value = ''
    confirmError.value = false
    showModal.value = true
    nextTick(() => confirmInput.value?.focus())
  } else {
    // 开启直接生效
    enabled.value = true
    updateSettings({ enabled: true })
  }
}

async function handleConfirm() {
  if (confirmText.value.trim() !== '我知道了') {
    confirmError.value = true
    return
  }

  confirmError.value = false
  confirmText.value = ''

  if (currentStep.value < 3) {
    currentStep.value++
    nextTick(() => confirmInput.value?.focus())
  } else {
    // 3 次确认全部通过，关闭功能
    showModal.value = false
    enabled.value = false
    await updateSettings({ enabled: false })
  }
}

function closeModal() {
  showModal.value = false
  confirmText.value = ''
  confirmError.value = false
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

.toggle-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.status-text {
  font-size: 14px;
}

.status-on {
  color: var(--color-success);
  font-weight: 600;
}

.status-off {
  color: var(--color-danger);
  font-weight: 600;
}

/* 弹框遮罩 */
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
  padding: 28px 24px;
  width: 420px;
  max-width: 90vw;
  box-shadow: var(--shadow-modal);
}

.modal-step {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-bottom: 12px;
}

.modal-warning {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-danger);
  line-height: 1.6;
  margin-bottom: 20px;
}

.modal-input-row {
  margin-bottom: 8px;
}

.modal-input {
  width: 100%;
}

.error-msg {
  color: var(--color-danger);
  font-size: 13px;
  margin-bottom: 8px;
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
