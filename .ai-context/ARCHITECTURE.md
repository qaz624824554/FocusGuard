# 技术架构文档

## 技术选型

| 类别 | 选型 | 理由 |
|-----|------|------|
| 语言 | JavaScript (ES6+) | Chrome 扩展原生支持，无需额外编译 |
| 前端框架 | Vue 3 (Composition API) | 组件化开发效率高 |
| 构建工具 | Vite + @crxjs/vite-plugin | 专为 Chrome 扩展优化，HMR 开发体验好 |
| 数据存储 | chrome.storage.local | 本地存储，无需后端 |
| 样式方案 | CSS Variables + prefers-color-scheme | 实现明暗主题自动切换，轻量无依赖 |

## 项目文件结构

```
FocusGuard/
├── .ai-context/                  # AI 专属上下文目录
│   ├── CONTINUE.md
│   ├── REQUIREMENTS.md
│   ├── ARCHITECTURE.md
│   └── PROGRESS.md
├── src/
│   ├── background/
│   │   └── index.js              # Service Worker：拦截逻辑 + 图标点击处理
│   ├── options/
│   │   ├── index.html            # Options 页面入口
│   │   ├── main.js               # Vue 应用挂载
│   │   ├── App.vue               # 根组件
│   │   └── components/
│   │       ├── BlacklistManager.vue   # 黑名单管理组件
│   │       ├── TimeRuleManager.vue    # 时间段规则组件
│   │       └── FeatureToggle.vue      # 功能开关（含灵魂拷问）
│   ├── blocked/
│   │   ├── index.html            # 提醒页面入口
│   │   ├── main.js               # Vue 应用挂载
│   │   └── App.vue               # 提醒页面（警醒文字 + 倒计时）
│   ├── storage/
│   │   └── index.js              # chrome.storage.local 封装（CRUD）
│   ├── utils/
│   │   └── domain.js             # 域名清洗工具函数
│   └── styles/
│       └── theme.css             # 明暗主题 CSS 变量
├── public/
│   └── icons/                    # 插件图标（16/48/128）
├── manifest.json                 # Manifest V3 配置（由 crxjs 处理）
├── vite.config.js                # Vite 构建配置
├── package.json
└── README.md
```

## 模块说明

### 1. 数据存储层（storage/index.js）
- **职责**：封装 chrome.storage.local 的读写操作
- **输出 API**：
  - `getBlockedSites()` / `addBlockedSite(url)` / `removeBlockedSite(id)`
  - `getTimeRules()` / `addTimeRule(startTime, endTime)` / `removeTimeRule(id)`
  - `getSettings()` / `updateSettings(settings)`
- **数据结构**：存储 blockedSites 数组、timeRules 数组、settings 对象

### 2. 工具函数（utils/domain.js）
- **职责**：域名清洗（去除协议、www、路径、端口等，保留纯域名）
- **输入**：用户输入的任意网址字符串
- **输出**：清洗后的纯域名（如 `bilibili.com`）

### 3. Options 页面 — 黑名单管理（BlacklistManager.vue）
- **职责**：展示黑名单列表，提供添加/删除功能
- **输入**：用户输入的网址
- **处理**：调用 domain.js 清洗 → 调用 storage API 保存
- **输出**：更新后的黑名单列表

### 4. Options 页面 — 时间段管理（TimeRuleManager.vue）
- **职责**：展示时间段规则列表，提供添加/删除功能
- **输入**：用户选择的开始/结束时间（HH:mm）
- **处理**：调用 storage API 保存
- **输出**：更新后的时间段列表

### 5. Options 页面 — 功能开关（FeatureToggle.vue）
- **职责**：显示当前开关状态，开启时一键切换，关闭时触发 3 次灵魂拷问
- **灵魂拷问流程**：3 个 Modal 弹框，每次显示不同警醒文案，用户必须输入"我知道了"才能进入下一步
- **输出**：更新 settings.enabled 状态

### 6. Background Service Worker（background/index.js）
- **职责**：
  - 监听 `chrome.tabs.onUpdated`，检测页面 URL 变更
  - 从 storage 读取黑名单和时间段规则
  - 判断当前时间是否在屏蔽时段内 + URL 是否匹配黑名单
  - 匹配则跳转到 blocked 页面
  - 监听 `chrome.action.onClicked`，点击图标打开 Options 页面
- **域名匹配逻辑**：提取页面 URL 的 hostname，检查是否以黑名单域名结尾（支持子域名）

### 7. 提醒页面（blocked/App.vue）
- **职责**：展示警醒文字 + 当前屏蔽时间段结束的倒计时
- **输入**：通过 URL 参数接收当前时间段的结束时间
- **倒计时**：每秒更新，显示"距离解锁还有 X 小时 X 分钟 X 秒"

## 接口设计

### 模块间通信
- Options 页面 ↔ Storage：直接调用 storage/index.js 的函数
- Background ↔ Storage：直接调用 storage/index.js 的函数
- Background → Blocked Page：通过 URL 参数传递结束时间（`blocked/index.html?endTime=12:00`）
- 图标点击 → Options Page：通过 `chrome.runtime.openOptionsPage()` 打开

### 数据流
```
用户操作 Options 页面
       ↓
storage/index.js 写入 chrome.storage.local
       ↓
Background Service Worker 读取最新配置
       ↓
tabs.onUpdated 触发 → 匹配检查 → 跳转 blocked 页面
```
