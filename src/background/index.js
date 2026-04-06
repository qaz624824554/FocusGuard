// Service Worker：拦截逻辑 + 图标点击处理

import { getRuleGroups, getSettings } from '../storage/index.js'
import { isUrlMatchSite } from '../utils/domain.js'
import { getTodayType } from '../utils/holiday.js'

// 点击插件图标时打开 Options 页面
chrome.action.onClicked.addListener(() => {
  chrome.runtime.openOptionsPage()
})

// 判断当前时间是否在某个时间段内
function isInTimeRange(rule) {
  const now = new Date()
  const hours = now.getHours().toString().padStart(2, '0')
  const minutes = now.getMinutes().toString().padStart(2, '0')
  const current = `${hours}:${minutes}`

  return current >= rule.startTime && current < rule.endTime
}

// 在规则组的时间段列表中查找当前命中的时间段，返回该规则（用于获取 endTime）
function findMatchingTimeRule(timeRules) {
  for (const rule of timeRules) {
    if (isInTimeRange(rule)) {
      return rule
    }
  }
  return null
}

// 检查 URL 是否命中某个规则组的网站列表
function isUrlMatchedInGroup(url, sites) {
  return sites.some((site) => isUrlMatchSite(url, site))
}

// 执行拦截检查
async function checkAndBlock(tabId, url) {
  // 忽略 chrome 内部页面和扩展页面
  if (!url.startsWith('http://') && !url.startsWith('https://')) return

  // 读取设置，检查功能是否开启
  const settings = await getSettings()
  if (!settings.enabled) return

  // 读取规则组和今日类型
  const [ruleGroups, todayType] = await Promise.all([
    getRuleGroups(),
    getTodayType()
  ])

  // 遍历所有规则组
  for (const group of ruleGroups) {
    // 检查生效日类型
    if (group.dayType !== 'all' && group.dayType !== todayType) continue

    // 检查 URL 是否命中该规则组的网站列表
    if (!isUrlMatchedInGroup(url, group.sites)) continue

    // 检查当前时间是否在该规则组的屏蔽时段内
    const matchedRule = findMatchingTimeRule(group.timeRules)
    if (!matchedRule) continue

    // 命中！跳转到提醒页面
    const blockedPageUrl = chrome.runtime.getURL(
      `src/blocked/index.html?endTime=${encodeURIComponent(matchedRule.endTime)}`
    )

    chrome.tabs.update(tabId, { url: blockedPageUrl })
    return
  }
}

// 监听标签页更新，执行拦截逻辑
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  // URL 变更时检测（新导航）
  if (changeInfo.url) {
    await checkAndBlock(tabId, changeInfo.url)
    return
  }

  // 页面开始加载时也检测（修复 F5 刷新不触发拦截的问题）
  if (changeInfo.status === 'loading' && tab.url) {
    await checkAndBlock(tabId, tab.url)
  }
})
