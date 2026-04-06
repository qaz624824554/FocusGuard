# FocusGuard（专注守卫）

## 项目简介
> 一款 Chrome 浏览器扩展插件，通过按时间段屏蔽指定网站，帮助你在工作和学习时间保持专注。

## 功能概览
- **规则组管理**：创建多个独立规则组，每组包含自己的网站列表和时间段，灵活配置不同场景
- **生效日类型**：规则组可设置为"每天"、"仅工作日"或"仅节假日"生效，自动通过 API 判断今日类型
- **智能 URL 匹配**：支持域名匹配（含子域名）、路径匹配、查询参数匹配，精确控制屏蔽范围
- **智能拦截与跳转**：屏蔽时段内自动拦截匹配网站（包括 F5 刷新），跳转至提醒页面
- **倒计时提醒页面**：显示警醒文字和距离当前时间段结束的实时倒计时
- **规则组导入/导出**：支持将选定规则组导出为 JSON 文件（全选/多选），导入时自动检测重名冲突，可选择覆盖或跳过
- **删除二次确认**：删除规则组、网站、时间段前弹出确认弹窗，防止误操作
- **灵魂拷问开关**：关闭功能需通过 3 次确认，每次需输入"我知道了"，防止冲动关闭
- **明暗主题**：自动跟随系统主题切换

## 技术栈
- **语言**：JavaScript (ES6+)
- **框架**：Vue 3 (Composition API)
- **构建工具**：Vite + @crxjs/vite-plugin
- **数据存储**：chrome.storage.local
- **扩展规范**：Chrome Extensions Manifest V3

## 项目结构
```
FocusGuard/
├── src/
│   ├── background/           # Service Worker（拦截逻辑）
│   ├── options/              # 设置页面（独立标签页）
│   │   └── components/       # Vue 组件（RuleGroupManager、ImportExportManager、ConfirmDialog、FeatureToggle）
│   ├── blocked/              # 提醒页面（倒计时）
│   ├── storage/              # 数据存储封装
│   ├── utils/                # 工具函数（URL 解析、节假日判断）
│   └── styles/               # 主题样式
├── public/icons/             # 插件图标
├── manifest.json             # 扩展配置
└── vite.config.js            # 构建配置
```

## 快速开始

### 安装依赖
```bash
npm install
```

### 开发模式
```bash
npm run dev
```

### 构建生产版本
```bash
npm run build
```

### 加载扩展
1. 打开 Chrome，访问 `chrome://extensions/`
2. 开启右上角"开发者模式"
3. 点击"加载已解压的扩展程序"
4. 选择项目 `dist` 目录

### 配置说明
- 点击 Chrome 工具栏的 FocusGuard 图标，直接打开设置页面
- 创建规则组，在组内管理屏蔽网站和时间段
- 每个规则组可独立设置生效日类型（每天/仅工作日/仅节假日）
- 添加网站时支持输入完整 URL，自动解析域名、路径和参数
- 所有配置自动保存，即时生效

## 开发备注
- 使用 `chrome.tabs.onUpdated` 监听方案实现网站拦截，同时监听 URL 变更和页面加载状态，覆盖 F5 刷新场景
- URL 输入自动解析为域名、路径、参数三部分，支持精细化匹配
- 域名匹配支持子域名（如设置 `bilibili.com` 自动匹配 `www.bilibili.com`、`space.bilibili.com`）
- 路径匹配支持前缀匹配，参数匹配要求包含且值一致
- 多个规则组独立生效，命中任一即触发拦截
- 节假日判断通过外部 API 获取，每日缓存一次，API 不可达时降级为工作日
- 明暗主题通过 CSS Variables + `prefers-color-scheme` 媒体查询实现

![参考图](public/images/preview.png)
