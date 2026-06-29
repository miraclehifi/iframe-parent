# Artifact 预览对接文档

**更新时间**: 2026-06-29  
**适用版本**: askai 子应用（Wujie 无界微前端）

---

## 概述

askai 以 Wujie 子应用形式嵌入主平台。Artifact 预览涉及两个通信通道：

- **`window.parent.postMessage`** — 子应用 → 主平台（单向通知）
- **Wujie Bus** — 主平台 ↔ 子应用（双向事件总线）

---

## 通信协议

### 1. postMessage（子应用 → 主平台）

#### `OPEN_PREVIEW_PAGE`

用户点击 ArtifactCard 时触发，通知主平台打开预览页面。

```ts
window.parent.postMessage(
  {
    type: 'OPEN_PREVIEW_PAGE',
    data: {
      code: string,      // HTML 产物内容
      fileName: string,  // 文件名
      type: string,      // 文件类型，如 'html'
    }
  },
  '*'
)
```

#### `PREVISIT_SUMMARY_READY`

用户点击发送按钮后，AI 摘要生成完成 + 截图完成时触发。  
`picture` 使用 [Transferable](https://developer.mozilla.org/en-US/docs/Web/API/Transferable) 传输（零拷贝）。

```ts
window.parent.postMessage(
  {
    type: 'PREVISIT_SUMMARY_READY',
    data: {
      text: string,          // AI 生成的预访摘要文本
      picture: ArrayBuffer,  // 预览页截图（PNG），以 ArrayBuffer 零拷贝传输
      mimeType: string,      // 图片 MIME 类型，固定为 'image/png'
    }
  },
  '*',
  [picture]  // transferable，主平台接收后子应用不再持有
)
```

**主平台还原图片：**

```ts
const blob = new Blob([event.data.data.picture], { type: event.data.data.mimeType })
const url = URL.createObjectURL(blob)
// 使用完毕后记得 URL.revokeObjectURL(url)
```

**主平台监听示例：**

```ts
window.addEventListener('message', (event) => {
  if (event.data?.type === 'OPEN_PREVIEW_PAGE') {
    const { code, fileName, type } = event.data.data
    // 打开预览页面
  }

  if (event.data?.type === 'PREVISIT_SUMMARY_READY') {
    const { text, picture } = event.data.data
    // text: 摘要文本
    // picture: Blob，可用 URL.createObjectURL(picture) 显示图片
  }
})
```

---

### 2. Wujie Bus（双向）

#### `CLOSE_PREVIEW`（子应用 → 主平台）

用户在预览页点击关闭时触发。

```ts
// 子应用发出
window.$wujie?.bus.$emit('CLOSE_PREVIEW', {})

// 主平台监听
bus.$on('CLOSE_PREVIEW', () => {
  // 关闭预览面板
})
```

---

## 完整触发流程

### 点击 ArtifactCard（预览）

```text
用户点击卡片
  → 子应用拉取文件内容（getFileDownloadUrl + fetch）
  → postMessage: OPEN_PREVIEW_PAGE   （通知主平台打开预览页）
  → 写入 usePreviewStore             （PreviewPage 响应式更新）
```

### 点击发送按钮

```text
用户点击发送
  │
  ├─ ① 拉取文件内容 → 写入 usePreviewStore → PreviewPage 渲染 iframe
  │
  └─ 并行执行（Promise.all）：
       ┌─ WS 发送 generatePrevisitSummary ──────────────────────────────┐
       │    payload: { identifier, fileId, file_display_name, biz_type } │
       │    等待服务端 WS 响应，返回 summary: string                      │
       └────────────────────────────────────────────────────────────────┘
       ┌─ 截图 PreviewPage 已渲染的 iframe ─────────────────────────────┐
       │    从 usePreviewStore 取 previewIframe（HtmlPreview 注册）       │
       │    读取 iframe.contentDocument.body                              │
       │    toPng(body) → fetch(dataUrl) → Blob                          │
       └────────────────────────────────────────────────────────────────┘
  │
  └─ 两者均完成 → postMessage: PREVISIT_SUMMARY_READY
       { text: summary, picture: Blob }  // picture 以 Transferable 传输
```

#### 前置条件

| 条件 | 说明 |
| --- | --- |
| PreviewPage 已渲染 | 用户须先点击过 ArtifactCard，iframe 完成加载并注册到 store，截图才能成功 |
| WS 连接就绪 | `agentKitClient` 存在，否则提示"连接未就绪"并中止 |

#### 错误处理

| 错误 | 原因 | 表现 |
| --- | --- | --- |
| 预览容器未就绪 | 发送时 PreviewPage 的 iframe 尚未注册到 store | `message.error` 提示，流程中止 |
| WS 超时 / 服务端错误 | `waitForPrevisitSummary` 抛出 | `message.error` 提示，流程中止 |
| 截图失败 | iframe body 为空或 toPng 内部错误 | `message.error` 提示，流程中止 |

> **注意**：WS 发送和截图并行执行，任意一个失败都会中止整个流程，`PREVISIT_SUMMARY_READY` 不会发出。

---

## 数据结构

```ts
// postMessage 载体
interface OpenPreviewPagePayload {
  code: string
  fileName?: string
  type?: string        // 'html' | 'markdown' | 'text'
}

interface PrevisitSummaryPayload {
  text: string            // 摘要正文
  picture: ArrayBuffer    // PNG 截图，零拷贝 Transferable
  mimeType: string        // 固定为 'image/png'
}
```

---

## 调试

子应用内所有关键节点均有统一前缀日志，浏览器控制台过滤 `[ARTIFACT_PREVIEW]` 即可查看完整链路：

| 日志内容 | 触发位置 |
| --- | --- |
| `setPreview 调用` | 数据写入 store |
| `iframe 加载完成，注册到 store` | PreviewPage iframe 渲染完毕 |
| `开始截图，body 尺寸` | 截图前诊断 |
| `dataUrl 前50字符` | toPng 成功确认 |
| `截图完成，blob size` | 截图结束 |
