// Service Worker：拦截逻辑 + 图标点击处理

import { getBlockedSites, getTimeRules, getSettings } from '../storage/index.js'
import { isDomainMatch } from '../utils/domain.js'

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

// 查找当前命中的时间段规则，返回该规则（用于获取 endTime）
function findMatchingRule(rules) {
  for (const rule of rules) {
    if (isInTimeRange(rule)) {
      return rule
    }
  }
  return null
}

// 检查 URL 是否匹配黑名单中的任一域名
function isUrlBlocked(url, blockedSites) {
  let hostname
  try {
    hostname = new URL(url).hostname
  } catch {
    return false
  }

  return blockedSites.some((site) => isDomainMatch(hostname, site.url))
}

// 监听标签页更新，执行拦截逻辑
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  // 仅在页面 URL 变更时检测
  if (changeInfo.url === undefined) return

  const url = changeInfo.url

  // 忽略 chrome 内部页面和扩展页面
  if (!url.startsWith('http://') && !url.startsWith('https://')) return

  // 读取设置，检查功能是否开启
  const settings = await getSettings()
  if (!settings.enabled) return

  // 读取黑名单和时间段规则
  const [blockedSites, timeRules] = await Promise.all([
    getBlockedSites(),
    getTimeRules()
  ])

  // 检查 URL 是否命中黑名单
  if (!isUrlBlocked(url, blockedSites)) return

  // 检查当前时间是否在屏蔽时段内
  const matchedRule = findMatchingRule(timeRules)
  if (!matchedRule) return

  // 命中！跳转到提醒页面，通过 URL 参数传递结束时间
  const blockedPageUrl = chrome.runtime.getURL(
    `src/blocked/index.html?endTime=${encodeURIComponent(matchedRule.endTime)}`
  )

  chrome.tabs.update(tabId, { url: blockedPageUrl })
})
