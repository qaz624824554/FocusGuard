// chrome.storage.local 封装，提供黑名单/时间段/设置的 CRUD API

const KEYS = {
  BLOCKED_SITES: 'blockedSites',
  TIME_RULES: 'timeRules',
  SETTINGS: 'settings'
}

const DEFAULT_SETTINGS = {
  enabled: true
}

// 通用读取
function get(key, defaultValue) {
  return new Promise((resolve) => {
    chrome.storage.local.get({ [key]: defaultValue }, (result) => {
      resolve(result[key])
    })
  })
}

// 通用写入
function set(key, value) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [key]: value }, resolve)
  })
}

// ===== 黑名单网站 =====

export async function getBlockedSites() {
  return get(KEYS.BLOCKED_SITES, [])
}

export async function addBlockedSite(url) {
  const sites = await getBlockedSites()
  const site = {
    id: Date.now().toString(),
    url,
    createdAt: Date.now()
  }
  sites.push(site)
  await set(KEYS.BLOCKED_SITES, sites)
  return site
}

export async function removeBlockedSite(id) {
  const sites = await getBlockedSites()
  const filtered = sites.filter((s) => s.id !== id)
  await set(KEYS.BLOCKED_SITES, filtered)
}

// ===== 屏蔽时间段 =====

export async function getTimeRules() {
  return get(KEYS.TIME_RULES, [])
}

export async function addTimeRule(startTime, endTime) {
  const rules = await getTimeRules()
  const rule = {
    id: Date.now().toString(),
    startTime,
    endTime
  }
  rules.push(rule)
  await set(KEYS.TIME_RULES, rules)
  return rule
}

export async function removeTimeRule(id) {
  const rules = await getTimeRules()
  const filtered = rules.filter((r) => r.id !== id)
  await set(KEYS.TIME_RULES, filtered)
}

// ===== 全局设置 =====

export async function getSettings() {
  return get(KEYS.SETTINGS, DEFAULT_SETTINGS)
}

export async function updateSettings(settings) {
  const current = await getSettings()
  const updated = { ...current, ...settings }
  await set(KEYS.SETTINGS, updated)
  return updated
}
