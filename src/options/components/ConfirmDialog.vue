<template>
  <div v-if="visible" class="modal-overlay" @click.self="handleCancel">
    <div class="modal">
      <h3 class="modal-title">{{ title }}</h3>
      <p class="modal-content">{{ message }}</p>
      <div class="modal-actions">
        <button class="btn btn-cancel" @click="handleCancel">取消</button>
        <button class="btn btn-danger" @click="handleConfirm">确认删除</button>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  visible: { type: Boolean, default: false },
  title: { type: String, default: '确认操作' },
  message: { type: String, default: '确定要执行此操作吗？' }
})

const emit = defineEmits(['confirm', 'cancel'])

function handleConfirm() {
  emit('confirm')
}

function handleCancel() {
  emit('cancel')
}
</script>

<style scoped>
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
  margin-bottom: 12px;
}

.modal-content {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin-bottom: 20px;
  line-height: 1.5;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.btn-cancel {
  background-color: var(--color-bg-secondary);
  color: var(--color-text);
}

.btn-cancel:hover {
  opacity: 0.8;
}
</style>
