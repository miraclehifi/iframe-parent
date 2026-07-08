# postMessage 通信接口文档

**适用项目**：`iframe-parent` 开发调试工具  
**通信双方**：父页面（`http://localhost:5173`）↔ 子容器（`http://localhost:5174/chat-preview`）  
**协议**：[Window.postMessage API](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage)

---

## 消息结构约定

所有消息体遵循统一的顶层结构：

```ts
interface Message {
  type: string      // 消息类型标识符，大写下划线命名
  payload?: unknown // 消息载荷，各类型自行定义
}
```

---

## 一、父 → 子（父页面发送，子容器接收）

父页面通过以下方式向子容器发送消息：

```js
iframeRef.current.contentWindow.postMessage(message, targetOrigin)
```

子容器需在初始化时注册监听：

```js
window.addEventListener('message', (event) => {
  // 生产环境必须校验来源
  if (event.origin !== 'http://localhost:5173') return

  const { type, payload } = event.data ?? {}
  // 按 type 分发处理
})
```

### 消息类型

#### `init`

父页面向子容器传递当前 CRM 记录的完整上下文，子容器据此初始化 AI 交互会话。

**顶层字段**：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `type` | `"init"` | ✓ | 固定值 |
| `payload.record_type` | `string` | ✓ | 记录类型标识，如 `"default__c"` |
| `payload.object_describe_api_name` | `string` | ✓ | 对象 API 名称，如 `"visit_personnel__c"` |
| `payload.rowId` | `string` | ✓ | 记录行 ID |
| `payload.object_describe_id` | `string` | ✓ | 对象描述 ID |
| `payload.lock_rule` | `string` | ✓ | 锁定规则标识 |
| `payload.lock_status` | `"0" \| "1"` | ✓ | 锁定状态，`"0"` 未锁定 |
| `payload.life_status` | `string` | ✓ | 记录生命周期状态，如 `"normal"` |
| `payload.requestId` | `string` | ✓ | 请求关联 ID（32位十六进制） |
| `payload.askai_interaction_unique_i__c` | `string` | ✓ | AI 交互唯一标识，格式 `{timestamp}-{hex6}` |
| `payload.__operateWidth` | `number` | — | 操作面板宽度（px） |
| `payload.__rules` | `RulesConfig` | — | 字段显隐/必填/只读规则，见下方 |
| `payload._cellStatus` | `CellStatus` | — | 字段级校验状态，见下方 |

**`__rules` 结构**：

```ts
interface RulesConfig {
  show_field: string[]        // 强制显示的字段
  hide_field: string[]        // 强制隐藏的字段
  required_field: string[]    // 必填字段列表
  no_required_field: string[] // 取消必填的字段
  readonly_field: string[]    // 只读字段列表
  no_readonly_field: string[] // 取消只读的字段
  _relatedRequiredFields: string[] // 关联必填字段
}
```

**`_cellStatus` 结构**：

```ts
interface CellStatus {
  [fieldApiName: string]: {
    require: boolean // 是否必填
  }
}
```

**动态业务字段命名约定**：

| 后缀 | 含义 | 示例 |
| --- | --- | --- |
| `__c` | 自定义字段值 | `"content_summary__c": "内容简述"` |
| `__c__r` | 关联字段展示值 | `"customer_name__c__r": "北京易动纷…"` |
| `__c__v` | 字段枚举 value | `"activity_stage__c__v": "A"` |
| `__c__o` | 字段其他补充 | `"tool_preparation__c__o": ""` |

**完整示例**：

```json
{
  "type": "init",
  "payload": {
    "record_type": "default__c",
    "object_describe_api_name": "visit_personnel__c",
    "rowId": "1783499758039146",
    "object_describe_id": "68d62ffc4dd8120001d0714d",
    "lock_rule": "default_lock_rule",
    "lock_status": "0",
    "life_status": "normal",
    "requestId": "ea3a713e1c3f4122825ff8a3727c55ef",
    "askai_interaction_unique_i__c": "1783499759140-edf8c5",
    "__operateWidth": 184,
    "__rules": {
      "show_field": [],
      "hide_field": [],
      "required_field": [
        "client_personnel__c",
        "my_team_member__c",
        "visit_time__c",
        "specific_location__c",
        "content_summary__c",
        "achieved_goal__c",
        "visit_strategy_and_plan__c",
        "sales_activity__c"
      ],
      "no_required_field": [],
      "readonly_field": [],
      "no_readonly_field": [],
      "_relatedRequiredFields": [
        "client_personnel__c",
        "my_team_member__c",
        "visit_time__c",
        "specific_location__c",
        "content_summary__c",
        "achieved_goal__c",
        "visit_strategy_and_plan__c",
        "sales_activity__c"
      ]
    },
    "_cellStatus": {
      "client_personnel__c": { "require": true },
      "my_team_member__c": { "require": true },
      "visit_time__c": { "require": true },
      "specific_location__c": { "require": true },
      "content_summary__c": { "require": true },
      "achieved_goal__c": { "require": true },
      "visit_strategy_and_plan__c": { "require": true },
      "sales_activity__c": { "require": true }
    },
    "customer_number__c": "FxCrmTest",
    "customer_name__c": "6a4e0945098eb90007dc4023",
    "customer_name__c__r": "北京易动纷享科技有限责任公司",
    "client_personnel__c": ["6a4e09aacd4a160007d92178"],
    "client_personnel__c__r": [{ "_id": "6a4e09aacd4a160007d92178", "name": "AskAi测试联系人" }],
    "my_team_member__c": ["6a4e0a0234d7110007b0fe71"],
    "my_team_member__c__r": [{ "_id": "6a4e0a0234d7110007b0fe71", "name": "AskAi测试OA道洋" }],
    "visit_time__c": 1783440000000,
    "specific_location__c": "具体地点",
    "content_summary__c": "内容简述-拜访目的",
    "achieved_goal__c": "达成目标",
    "visit_strategy_and_plan__c": "拜访策略和方案",
    "sales_activity__c": "6a4e0a5490386b0007443a33",
    "sales_activity__c__r": "XSHD-26070801",
    "activity_stage__c": "初步接触",
    "activity_stage__c__r": "初步接触",
    "activity_stage__c__v": "A",
    "note__c": "备注",
    "review_summary__c": "回归总结",
    "event_summary__c": "事件简述",
    "event_category__c": "事件类型",
    "event_source__c": "事件来源",
    "specific_work1__c": "活动说明",
    "code__c": "11",
    "tool_preparation__c": ["1"],
    "is_exhibition_customer__c": "0",
    "is_from_customer_event__c": "0",
    "customer_name_for_developm__c": "北京易动纷享科技有限责任公司",
    "customer_name_for_developm__c__r": "",
    "activity_segmentation__c": null,
    "specific_work__c": null,
    "customer_event_id__c": null,
    "visit_strategy_and_plan1__c": "",
    "__tbIndex": 0
  }
}
```

---

## 二、子 → 父（子容器发送，父页面接收）

子容器通过以下方式向父页面推送事件：

```js
window.parent.postMessage(message, 'http://localhost:5173')
```

父页面已注册的处理逻辑见 [DesktopPage.tsx:23-53](../src/pages/DesktopPage.tsx#L23-L53)。

### 推送消息类型

#### `PREVISIT_SUMMARY_READY`

子应用完成预访摘要生成后主动推送，触发父页面渲染摘要文本与截图预览。

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `type` | `"PREVISIT_SUMMARY_READY"` | ✓ | 固定值 |
| `payload.text` | `string` | ✓ | 摘要文字内容 |
| `payload.picture` | `Blob \| ArrayBuffer` | ✓ | 截图二进制数据，优先传 `Blob` |
| `payload.mimeType` | `string` | — | 图片 MIME 类型，缺省时父页面按 `image/png` 处理 |
| `payload.askai_interaction_unique_i__c` | `string` | ✓ | AI 交互唯一标识，与 `init` 消息中的值对应，用于关联会话 |

**示例**：

```js
window.parent.postMessage(
  {
    type: 'PREVISIT_SUMMARY_READY',
    payload: {
      text: '用户当前浏览的是商品详情页，主要内容为…',
      picture: screenshotBlob,
      mimeType: 'image/png',
      askai_interaction_unique_i__c: '1783499759140-edf8c5',
    },
  },
  'http://localhost:5173'
)
```

**父页面处理行为**：
- 释放上一张截图的 Object URL（防内存泄漏）
- 将 `ArrayBuffer` 自动转为 `Blob`
- 通过 `URL.createObjectURL` 生成预览链接
- 在消息日志中追加：`↓ PREVISIT_SUMMARY_READY: {text 前40字}… ({size}KB)`

---

## 三、消息时序图

```
父页面 (localhost:5173)                子容器 (localhost:5174)
        │                                       │
        │  postMessage({ type: 'init', ...})    │
        │ ────────────────────────────────────▶ │
        │                                       │  加载 CRM 记录上下文
        │                                       │  生成摘要 + 截图
        │                                       │
        │  PREVISIT_SUMMARY_READY               │
        │ ◀──────────────────────────────────── │
        │  { text, picture, mimeType,           │
        │    askai_interaction_unique_i__c }     │
        │                                       │
        │  渲染摘要 + 截图预览                    │
```

---

## 四、安全约束

| 项目 | 开发环境 | 生产要求 |
|------|----------|----------|
| 发送时 `targetOrigin` | 父页面默认 `*` | 必须指定精确 origin |
| 接收时 `event.origin` 校验 | 建议加上 | **必须**校验，拒绝未知来源 |
| 消息体构造 | 父页面使用 `eval()` | **禁止**在生产环境保留 `eval` |

---

## 五、扩展新消息类型

在子容器侧新增推送时：

1. 在本文档"子 → 父"章节补充类型定义和字段表
2. 在父页面 [DesktopPage.tsx](../src/pages/DesktopPage.tsx) 的 `handler` 函数中添加对应分支
3. 更新消息时序图
