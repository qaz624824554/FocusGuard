<template>
  <div class="blocked-container">
    <div class="blocked-card">
      <div class="icon-shield">🛡️</div>
      <h1 class="blocked-title">保持专注！</h1>
      <p class="blocked-desc">这个网站已被 FocusGuard 屏蔽，现在不是浏览它的时候。</p>
      <p class="blocked-quote">{{ currentQuote }}</p>

      <div v-if="endTime" class="countdown-section">
        <p class="countdown-label">距离解锁还有</p>
        <div class="countdown-timer">
          <div class="time-block">
            <span class="time-value">{{ hours }}</span>
            <span class="time-unit">小时</span>
          </div>
          <span class="time-sep">:</span>
          <div class="time-block">
            <span class="time-value">{{ minutes }}</span>
            <span class="time-unit">分钟</span>
          </div>
          <span class="time-sep">:</span>
          <div class="time-block">
            <span class="time-value">{{ seconds }}</span>
            <span class="time-unit">秒</span>
          </div>
        </div>
      </div>

      <p v-else class="countdown-label">当前处于屏蔽时段内</p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const quotes = [
  '自律给你自由。',
  '你现在的努力，是未来的底气。',
  '每一次抵制诱惑，都是对自己的一次投资。',
  '专注是通往卓越的唯一道路。',
  '别让短暂的快乐，偷走你长远的目标。'
]

const endTime = ref('')
const hours = ref('00')
const minutes = ref('00')
const seconds = ref('00')
const currentQuote = ref('')
let timer = null

// 从 URL 参数获取结束时间
function getEndTimeFromUrl() {
  const params = new URLSearchParams(window.location.search)
  return params.get('endTime') || ''
}

// 计算剩余时间
function updateCountdown() {
  if (!endTime.value) return

  const now = new Date()
  const [endH, endM] = endTime.value.split(':').map(Number)

  const end = new Date()
  end.setHours(endH, endM, 0, 0)

  let diff = end.getTime() - now.getTime()
  if (diff <= 0) {
    // 时间已到，倒计时归零
    hours.value = '00'
    minutes.value = '00'
    seconds.value = '00'
    clearInterval(timer)
    return
  }

  const totalSeconds = Math.floor(diff / 1000)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60

  hours.value = h.toString().padStart(2, '0')
  minutes.value = m.toString().padStart(2, '0')
  seconds.value = s.toString().padStart(2, '0')
}

onMounted(() => {
  endTime.value = getEndTimeFromUrl()
  currentQuote.value = quotes[Math.floor(Math.random() * quotes.length)]
  updateCountdown()
  timer = setInterval(updateCountdown, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<style scoped>
.blocked-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 20px;
}

.blocked-card {
  text-align: center;
  max-width: 480px;
  width: 100%;
}

.icon-shield {
  font-size: 64px;
  margin-bottom: 16px;
}

.blocked-title {
  font-size: 32px;
  margin-bottom: 12px;
}

.blocked-desc {
  font-size: 15px;
  color: var(--color-text-secondary);
  margin-bottom: 20px;
  line-height: 1.6;
}

.blocked-quote {
  font-size: 16px;
  font-style: italic;
  color: var(--color-primary);
  margin-bottom: 36px;
  padding: 12px 16px;
  border-left: 3px solid var(--color-primary);
  text-align: left;
}

.countdown-section {
  margin-top: 8px;
}

.countdown-label {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin-bottom: 12px;
}

.countdown-timer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.time-block {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.time-value {
  font-size: 40px;
  font-weight: 700;
  font-family: monospace;
  color: var(--color-danger);
  line-height: 1;
}

.time-unit {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin-top: 4px;
}

.time-sep {
  font-size: 32px;
  font-weight: 700;
  color: var(--color-danger);
  align-self: flex-start;
}
</style>
