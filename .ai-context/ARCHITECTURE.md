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
│   │       ├── RuleGroupManager.vue      # 规则组管理组件（含网站和时间段管理、删除二次确认）
│   │       ├── ImportExportManager.vue  # 规则组导入/导出组件
│   │       ├── ConfirmDialog.vue        # 通用确认弹窗组件
│   │       └── FeatureToggle.vue        # 功能开关（含灵魂拷问）
│   ├── blocked/
│   │   ├── index.html            # 提醒页面入口
│   │   ├── main.js               # Vue 应用挂载
│   │   └── App.vue               # 提醒页面（警醒文字 + 倒计时）
│   ├── storage/
│   │   └── index.js              # chrome.storage.local 封装（规则组 CRUD）
│   ├── utils/
│   │   ├── domain.js             # URL 解析与匹配工具函数
│   │   └── holiday.js            # 节假日 API 请求与每日缓存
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
  - `getRuleGroups()` / `addRuleGroup(name, dayType)` / `removeRuleGroup(groupId)` / `updateRuleGroup(groupId, updates)`
  - `addSiteToGroup(groupId, siteData)` / `removeSiteFromGroup(groupId, siteId)`
  - `addTimeRuleToGroup(groupId, startTime, endTime)` / `removeTimeRuleFromGroup(groupId, ruleId)`
  - `importRuleGroups(newGroups, overwriteIds)` — 批量导入规则组，支持覆盖指定 ID 的已有规则组
  - `getSettings()` / `updateSettings(settings)`
- **数据结构**：存储 ruleGroups 数组（每组含 sites 和 timeRules）、settings 对象

### 2. URL 解析与匹配工具（utils/domain.js）
- **职责**：解析用户输入的 URL（提取域名、路径、参数），以及匹配页面 URL 与屏蔽规则
- **核心函数**：
  - `parseUrl(input)` — 解析 URL，返回 `{ domain, path, params }`
  - `formatSiteDisplay(site)` — 格式化显示文本
  - `isUrlMatchSite(pageUrl, site)` — 判断页面 URL 是否匹配某个屏蔽规则（支持域名/路径/参数匹配）

### 3. 节假日判断工具（utils/holiday.js）
- **职责**：请求节假日 API 判断今天是工作日还是节假日，结果每日缓存
- **API**：`http://api.haoshenqi.top/holiday/today`，返回"工作"或"休息"
- **缓存策略**：以日期为 key 存储到 chrome.storage.local，同一天内不重复请求
- **降级策略**：API 不可达时默认为工作日

### 4. Options 页面 — 规则组管理（RuleGroupManager.vue）
- **职责**：管理多个规则组，每个规则组内独立管理网站列表和时间段列表
- **规则组操作**：创建（设置名称和生效日类型）、删除（二次确认）、修改生效日类型
- **网站操作**：输入 URL 自动解析为域名+路径+参数，添加/删除（二次确认）
- **时间段操作**：选择开始/结束时间，添加/删除（二次确认）
- **依赖**：ConfirmDialog.vue 通用确认弹窗组件

### 4.1 Options 页面 — 导入/导出（ImportExportManager.vue）
- **职责**：规则组的批量导入和导出
- **导出**：弹窗多选规则组（含全选/取消全选），导出为 JSON 文件，文件名含年月日时分秒
- **导入**：选择 JSON 文件 → 校验格式 → 检测重名冲突 → 用户选择覆盖/跳过 → 写入存储
- **输出**：导入成功后通知父组件刷新规则组列表

### 4.2 通用确认弹窗（ConfirmDialog.vue）
- **职责**：通用的确认/取消弹窗，接收标题和内容，通过事件返回用户选择

### 5. Options 页面 — 功能开关（FeatureToggle.vue）
- **职责**：显示当前开关状态，开启时一键切换，关闭时触发 3 次灵魂拷问
- **灵魂拷问流程**：3 个 Modal 弹框，每次显示不同警醒文案，用户必须输入"我知道了"才能进入下一步
- **输出**：更新 settings.enabled 状态

### 6. Background Service Worker（background/index.js）
- **职责**：
  - 监听 `chrome.tabs.onUpdated`，检测页面 URL 变更和页面加载（覆盖 F5 刷新场景）
  - 从 storage 读取规则组
  - 获取今日类型（工作日/节假日）
  - 遍历规则组：检查生效日类型 → 检查 URL 是否匹配网站列表（支持路径/参数匹配） → 检查当前时间是否在时间段内
  - 命中则跳转到 blocked 页面
  - 监听 `chrome.action.onClicked`，点击图标打开 Options 页面

### 7. 提醒页面（blocked/App.vue）
- **职责**：展示警醒文字 + 当前屏蔽时间段结束的倒计时
- **输入**：通过 URL 参数接收当前时间段的结束时间
- **倒计时**：每秒更新，显示"距离解锁还有 X 小时 X 分钟 X 秒"

## 接口设计

### 模块间通信
- Options 页面 ↔ Storage：直接调用 storage/index.js 的函数
- Background ↔ Storage：直接调用 storage/index.js 的函数
- Background → Holiday API：通过 utils/holiday.js 请求并缓存
- Background → Blocked Page：通过 URL 参数传递结束时间（`blocked/index.html?endTime=12:00`）
- 图标点击 → Options Page：通过 `chrome.runtime.openOptionsPage()` 打开

### 数据流
```
用户操作 Options 页面（规则组管理）
       ↓
storage/index.js 写入 chrome.storage.local
       ↓
Background Service Worker 读取最新规则组配置
       ↓
tabs.onUpdated 触发 → 获取今日类型 → 遍历规则组匹配检查 → 跳转 blocked 页面
```
