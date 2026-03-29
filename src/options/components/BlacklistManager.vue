<template>
  <div class="card blacklist-manager">
    <h2 class="section-title">网站黑名单</h2>
    <p class="section-desc">添加需要屏蔽的网站域名，支持自动匹配子域名</p>

    <div class="input-row">
      <input
        v-model="inputUrl"
        class="input input-url"
        type="text"
        placeholder="输入网址，如 bilibili.com"
        @keyup.enter="handleAdd"
      />
      <button class="btn btn-primary" @click="handleAdd">添加</button>
    </div>

    <p v-if="errorMsg" class="error-msg">{{ errorMsg }}</p>

    <div v-if="sites.length === 0" class="empty-tip">
      暂无屏蔽网站，请在上方添加
    </div>

    <ul v-else class="site-list">
      <li v-for="site in sites" :key="site.id" class="site-item">
        <span class="site-url">{{ site.url }}</span>
        <button class="btn btn-danger btn-sm" @click="handleRemove(site.id)">删除</button>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getBlockedSites, addBlockedSite, removeBlockedSite } from '../../storage/index.js'
import { cleanDomain } from '../../utils/domain.js'

const sites = ref([])
const inputUrl = ref('')
const errorMsg = ref('')

onMounted(async () => {
  sites.value = await getBlockedSites()
})

async function handleAdd() {
  errorMsg.value = ''
  const raw = inputUrl.value.trim()
  if (!raw) return

  const domain = cleanDomain(raw)
  if (!domain || !domain.includes('.')) {
    errorMsg.value = '请输入有效的域名，如 bilibili.com'
    return
  }

  // 检查是否已存在
  if (sites.value.some((s) => s.url === domain)) {
    errorMsg.value = '该网站已在黑名单中'
    return
  }

  const site = await addBlockedSite(domain)
  sites.value.push(site)
  inputUrl.value = ''
}

async function handleRemove(id) {
  await removeBlockedSite(id)
  sites.value = sites.value.filter((s) => s.id !== id)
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
  margin-bottom: 8px;
}

.input-url {
  flex: 1;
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

.site-list {
  list-style: none;
}

.site-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid var(--color-border);
}

.site-item:last-child {
  border-bottom: none;
}

.site-url {
  font-size: 14px;
  font-family: monospace;
}
</style>
