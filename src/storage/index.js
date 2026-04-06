// chrome.storage.local 封装，提供规则组和全局设置的 CRUD API

const KEYS = {
  RULE_GROUPS: 'ruleGroups',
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

// ===== 规则组 =====

export async function getRuleGroups() {
  return get(KEYS.RULE_GROUPS, [])
}

export async function addRuleGroup(name, dayType = 'all') {
  const groups = await getRuleGroups()
  const group = {
    id: Date.now().toString(),
    name,
    dayType,
    sites: [],
    timeRules: [],
    createdAt: Date.now()
  }
  groups.push(group)
  await set(KEYS.RULE_GROUPS, groups)
  return group
}

export async function removeRuleGroup(groupId) {
  const groups = await getRuleGroups()
  const filtered = groups.filter((g) => g.id !== groupId)
  await set(KEYS.RULE_GROUPS, filtered)
}

export async function updateRuleGroup(groupId, updates) {
  const groups = await getRuleGroups()
  const index = groups.findIndex((g) => g.id === groupId)
  if (index === -1) return null
  groups[index] = { ...groups[index], ...updates }
  await set(KEYS.RULE_GROUPS, groups)
  return groups[index]
}

// ===== 规则组内的网站管理 =====

export async function addSiteToGroup(groupId, siteData) {
  const groups = await getRuleGroups()
  const group = groups.find((g) => g.id === groupId)
  if (!group) return null
  const site = {
    id: Date.now().toString(),
    domain: siteData.domain,
    path: siteData.path || '',
    params: siteData.params || {},
    createdAt: Date.now()
  }
  group.sites.push(site)
  await set(KEYS.RULE_GROUPS, groups)
  return site
}

export async function removeSiteFromGroup(groupId, siteId) {
  const groups = await getRuleGroups()
  const group = groups.find((g) => g.id === groupId)
  if (!group) return
  group.sites = group.sites.filter((s) => s.id !== siteId)
  await set(KEYS.RULE_GROUPS, groups)
}

// ===== 规则组内的时间段管理 =====

export async function addTimeRuleToGroup(groupId, startTime, endTime) {
  const groups = await getRuleGroups()
  const group = groups.find((g) => g.id === groupId)
  if (!group) return null
  const rule = {
    id: Date.now().toString(),
    startTime,
    endTime
  }
  group.timeRules.push(rule)
  await set(KEYS.RULE_GROUPS, groups)
  return rule
}

export async function removeTimeRuleFromGroup(groupId, ruleId) {
  const groups = await getRuleGroups()
  const group = groups.find((g) => g.id === groupId)
  if (!group) return
  group.timeRules = group.timeRules.filter((r) => r.id !== ruleId)
  await set(KEYS.RULE_GROUPS, groups)
}

// ===== 规则组导入 =====

export async function importRuleGroups(newGroups, overwriteIds = []) {
  const groups = await getRuleGroups()

  // 先删除需要覆盖的规则组
  const filtered = groups.filter((g) => !overwriteIds.includes(g.id))

  // 为导入的规则组生成新 ID（除了覆盖的保留原 ID 用于识别，实际都生成新 ID）
  const imported = newGroups.map((g) => ({
    ...g,
    id: Date.now().toString() + Math.random().toString(36).slice(2, 8),
    createdAt: Date.now()
  }))

  const merged = [...filtered, ...imported]
  await set(KEYS.RULE_GROUPS, merged)
  return merged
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
