# FocusGuard（专注守卫）

## 项目简介
> 一款 Chrome 浏览器扩展插件，通过按时间段屏蔽指定网站，帮助你在工作和学习时间保持专注。

## 功能概览
- **网站黑名单管理**：手动添加/删除要屏蔽的网站，支持子域名自动匹配
- **时间段规则设置**：灵活配置多个屏蔽时间段，如 9:00-12:00、14:00-18:00
- **智能拦截与跳转**：屏蔽时段内自动拦截黑名单网站，跳转至提醒页面
- **倒计时提醒页面**：显示警醒文字和距离当前时间段结束的实时倒计时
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
│   │   └── components/       # Vue 组件
│   ├── blocked/              # 提醒页面（倒计时）
│   ├── storage/              # 数据存储封装
│   ├── utils/                # 工具函数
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
- 在设置页面管理黑名单网站和屏蔽时间段
- 所有配置自动保存，即时生效

## 开发备注
- 使用 `chrome.tabs.onUpdated` 监听方案实现网站拦截，灵活支持动态时间段判断
- 域名输入自动清洗（去除协议前缀、www、路径等），只保留纯域名
- 域名匹配支持子域名（如设置 `bilibili.com` 自动匹配 `www.bilibili.com`、`space.bilibili.com`）
- 重叠时间段允许共存，命中任一即触发屏蔽
- 明暗主题通过 CSS Variables + `prefers-color-scheme` 媒体查询实现
