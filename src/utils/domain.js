// 域名清洗：去除协议、www、路径、端口、查询参数，保留纯域名

export function cleanDomain(input) {
  let domain = input.trim().toLowerCase()

  // 去除协议前缀
  domain = domain.replace(/^(https?:\/\/)/, '')

  // 去除路径、查询参数、哈希
  domain = domain.split('/')[0]
  domain = domain.split('?')[0]
  domain = domain.split('#')[0]

  // 去除端口号
  domain = domain.split(':')[0]

  // 去除 www. 前缀
  domain = domain.replace(/^www\./, '')

  return domain
}

// 检查 hostname 是否匹配黑名单域名（支持子域名）
// 例如：黑名单 bilibili.com 匹配 bilibili.com、www.bilibili.com、space.bilibili.com
export function isDomainMatch(hostname, blockedDomain) {
  hostname = hostname.toLowerCase()
  blockedDomain = blockedDomain.toLowerCase()

  return hostname === blockedDomain || hostname.endsWith('.' + blockedDomain)
}
