// 节假日判断工具：请求 API 并每日缓存结果

const STORAGE_KEY = 'holidayCache'
const API_URL = 'http://api.haoshenqi.top/holiday/today'

/**
 * 获取今天的日期字符串（YYYY-MM-DD）
 */
function getTodayStr() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/**
 * 判断今天是否是工作日
 * 返回：'workday' | 'holiday'
 * API 返回 "工作" → workday，"休息" → holiday
 * 请求失败时降级为 workday
 * 每天只请求一次，结果缓存到 chrome.storage.local
 */
export async function getTodayType() {
  const today = getTodayStr()

  // 检查缓存
  const cached = await new Promise((resolve) => {
    chrome.storage.local.get({ [STORAGE_KEY]: null }, (result) => {
      resolve(result[STORAGE_KEY])
    })
  })

  if (cached && cached.date === today) {
    return cached.type
  }

  // 缓存过期或不存在，请求 API
  try {
    const response = await fetch(API_URL)
    const text = await response.text()
    const type = text.trim() === '休息' ? 'holiday' : 'workday'

    // 写入缓存
    await new Promise((resolve) => {
      chrome.storage.local.set({
        [STORAGE_KEY]: { date: today, type }
      }, resolve)
    })

    return type
  } catch {
    // 请求失败，降级为工作日
    return 'workday'
  }
}
