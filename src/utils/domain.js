// URL 解析与匹配工具函数

/**
 * 解析用户输入的 URL，提取域名、路径、查询参数
 * 输入示例：
 *   - bilibili.com → { domain: 'bilibili.com', path: '', params: {} }
 *   - https://www.example.com/search → { domain: 'example.com', path: '/search', params: {} }
 *   - https://www.example.com/search?q=keyword&lang=zh → { domain: 'example.com', path: '/search', params: { q: 'keyword', lang: 'zh' } }
 */
export function parseUrl(input) {
  let raw = input.trim()

  // 如果没有协议前缀，补上以便 URL 构造函数解析
  if (!/^https?:\/\//i.test(raw)) {
    raw = 'http://' + raw
  }

  let urlObj
  try {
    urlObj = new URL(raw)
  } catch {
    return null
  }

  // 提取纯域名（去除 www. 前缀）
  const domain = urlObj.hostname.toLowerCase().replace(/^www\./, '')

  // 提取路径（去除末尾斜杠，保留根路径为空字符串）
  let path = urlObj.pathname
  if (path === '/') {
    path = ''
  } else {
    path = path.replace(/\/+$/, '')
  }

  // 提取查询参数
  const params = {}
  urlObj.searchParams.forEach((value, key) => {
    params[key] = value
  })

  return { domain, path, params }
}

/**
 * 获取用于显示的 URL 文本
 */
export function formatSiteDisplay(site) {
  let display = site.domain
  if (site.path) {
    display += site.path
  }
  const paramKeys = Object.keys(site.params || {})
  if (paramKeys.length > 0) {
    const paramStr = paramKeys.map((k) => `${k}=${site.params[k]}`).join('&')
    display += '?' + paramStr
  }
  return display
}

/**
 * 检查页面 URL 是否匹配某个黑名单站点规则
 * - 域名：支持子域名匹配（bilibili.com 匹配 www.bilibili.com）
 * - 路径：如果规则指定了路径，页面路径必须以该路径开头
 * - 参数：如果规则指定了参数，页面 URL 必须包含这些参数且值一致
 */
export function isUrlMatchSite(pageUrl, site) {
  let urlObj
  try {
    urlObj = new URL(pageUrl)
  } catch {
    return false
  }

  const pageHostname = urlObj.hostname.toLowerCase().replace(/^www\./, '')
  const siteDomain = site.domain.toLowerCase()

  // 域名匹配（精确匹配或子域名匹配）
  if (pageHostname !== siteDomain && !pageHostname.endsWith('.' + siteDomain)) {
    return false
  }

  // 路径匹配：如果规则指定了路径，页面路径必须以该路径开头
  if (site.path) {
    const pagePath = urlObj.pathname.replace(/\/+$/, '')
    if (pagePath !== site.path && !pagePath.startsWith(site.path + '/')) {
      return false
    }
  }

  // 参数匹配：如果规则指定了参数，页面 URL 必须包含这些参数且值一致
  const siteParams = site.params || {}
  const paramKeys = Object.keys(siteParams)
  if (paramKeys.length > 0) {
    for (const key of paramKeys) {
      if (urlObj.searchParams.get(key) !== siteParams[key]) {
        return false
      }
    }
  }

  return true
}
