# 文本编辑工具

一个基于 React + Vite 的个人文本处理小工具，聚焦“快速清洗 + 转换 + 查找替换 + 历史恢复”。

## 功能

- 简繁转换（OpenCC）
- 常用文本清理（去括号、去空行、去中文行、去句末符号）
- 全角/半角转换、自动换行、自定义句末符号
- 查找替换（支持大小写、全词、正则）
- 撤销/重做与历史面板恢复
- 设置面板：主题、历史条目上限、历史字符预算、底部信息栏开关

## 历史默认配置

- 历史条目上限默认：`200`（最大）
- 历史字符预算默认：`2000000`（可在设置中调整，最大 `10000000`）

说明：正文和历史记录使用 IndexedDB 保存，并自动兼容旧版 localStorage 数据；如果浏览器里已有旧的本地设置，启动时会优先读取旧值。

## 本地开发

```bash
npm install
npm run dev
```

默认开发地址：`http://localhost:3000`

## 常用命令

```bash
npm run typecheck
npm run test
npm run build
npm run preview
```

## 技术栈

- React 19
- TypeScript
- Vite
- Tailwind CSS
- Vitest + Testing Library
