import { useEffect, useRef, useState } from 'react'
import Editor from '@monaco-editor/react'
import { Header } from '../components/Header'

const DEFAULT_CODE = `// 编写要发送的消息，点击「发送」后将通过 postMessage 发给 iframe
// 支持任意 JS 表达式，返回值即为消息体
({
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
})`

export default function DesktopPage() {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const [code, setCode] = useState(DEFAULT_CODE)
  const [targetOrigin, setTargetOrigin] = useState('*')
  const [log, setLog] = useState<{ ok: boolean; text: string }[]>([])
  const [summary, setSummary] = useState<{ text: string; imageUrl: string } | null>(null)
  const imageUrlRef = useRef<string | null>(null)

  useEffect(() => {
    const handler = (event: MessageEvent) => {
      if (event.data?.type === 'PREVISIT_SUMMARY_READY') {
        const { text, picture, mimeType, askai_interaction_unique_i__c } = event.data.payload ?? {}
        console.log(
          '[PREVISIT_SUMMARY_READY] picture:',
          Object.prototype.toString.call(picture),
          picture,
        )
        if (imageUrlRef.current) {
          URL.revokeObjectURL(imageUrlRef.current)
          imageUrlRef.current = null
        }
        const blob =
          picture instanceof Blob ? picture : new Blob([picture], { type: mimeType ?? 'image/png' })
        const url = URL.createObjectURL(blob)
        imageUrlRef.current = url
        setSummary({ text, imageUrl: url })
        setLog((prev) => [
          ...prev,
          {
            ok: true,
            text: `↓ PREVISIT_SUMMARY_READY: ${text.slice(0, 40)}… (${(blob.size / 1024).toFixed(1)}KB)${askai_interaction_unique_i__c ? ` [${askai_interaction_unique_i__c}]` : ''}`,
          },
        ])
      }
    }

    window.addEventListener('message', handler)
    return () => {
      window.removeEventListener('message', handler)
      if (imageUrlRef.current) {
        URL.revokeObjectURL(imageUrlRef.current)
      }
    }
  }, [])

  const handleSend = () => {
    try {
      // intentional eval: this is a dev-only postMessage simulator
      const message = eval(code)
      iframeRef.current?.contentWindow?.postMessage(message, targetOrigin)
      setLog((prev) => [...prev, { ok: true, text: `↑ ${JSON.stringify(message)}` }])
    } catch (err) {
      setLog((prev) => [...prev, { ok: false, text: `✕ ${String(err)}` }])
    }
  }

  return (
    <div className="bg-slate-100 flex flex-col h-screen">
      <Header />
      <main className="flex flex-1 overflow-hidden">
        {/* ── postMessage 模拟器面板 ── */}
        <div className="border-slate-700 bg-slate-900 w-1/8 flex flex-col flex-shrink-0 border-r">
          {/* 标题栏 */}
          <div className="border-slate-700 bg-slate-800 flex items-center gap-2 px-3 py-2 border-b">
            <span className="w-2 h-2 bg-blue-400 rounded-full" />
            <span className="font-mono text-xs font-bold text-blue-300">postMessage 模拟器</span>
          </div>

          {/* 目标源 */}
          <div className="border-slate-700 bg-slate-800 flex items-center gap-2 px-3 py-2 border-b">
            <span className="whitespace-nowrap text-slate-400 text-xs">目标源</span>
            <input
              value={targetOrigin}
              onChange={(e) => setTargetOrigin(e.target.value)}
              placeholder="* 或 http://localhost:5174"
              className="border-slate-600 bg-slate-700 text-slate-200 focus:border-blue-500 focus:outline-none flex-1 px-2 py-1 font-mono text-xs border rounded"
            />
          </div>

          {/* Monaco 编辑器 */}
          <div className="flex-1 min-h-0">
            <Editor
              defaultLanguage="javascript"
              value={code}
              onChange={(v) => setCode(v ?? '')}
              theme="vs-dark"
              options={{
                fontSize: 12,
                minimap: { enabled: false },
                scrollBeyondLastLine: false,
                lineNumbers: 'on',
                wordWrap: 'on',
                padding: { top: 8, bottom: 8 },
                tabSize: 2,
              }}
            />
          </div>

          {/* 发送按钮 */}
          <div className="border-slate-700 bg-slate-800 px-3 py-2 border-t">
            <button
              onClick={handleSend}
              className="flex w-full items-center justify-center gap-2 rounded bg-blue-600 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-500 active:bg-blue-700"
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M2 21l21-9L2 3v7l15 2-15 2v7z" />
              </svg>
              发送
            </button>
          </div>

          {/* 消息日志 */}
          {log.length > 0 && (
            <div className="max-h-36 border-slate-700 bg-slate-950 overflow-y-auto border-t">
              <div className="flex items-center justify-between px-3 py-1">
                <span className="text-[10px] uppercase tracking-wide text-slate-500">日志</span>
                <button
                  onClick={() => setLog([])}
                  className="text-[10px] text-slate-600 hover:text-slate-400"
                >
                  清空
                </button>
              </div>
              <div className="space-y-0.5 px-3 pb-2">
                {log.slice(-20).map((entry, i) => (
                  <div
                    key={i}
                    className={`break-all font-mono text-[11px] ${entry.ok ? 'text-emerald-400' : 'text-red-400'}`}
                  >
                    {entry.text}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── iframe ── */}
        <iframe
          ref={iframeRef}
          src="http://localhost:5174/chat-preview"
          className="flex-1 border-0"
          title="Ask AI"
        />

        {/* ── 子应用消息面板 ── */}
        <div className="border-slate-700 bg-slate-900 flex flex-col flex-shrink-0 w-1/4 border-l">
          <div className="border-slate-700 bg-slate-800 flex items-center gap-2 px-3 py-2 border-b">
            <span className="bg-violet-400 w-2 h-2 rounded-full" />
            <span className="text-violet-300 font-mono text-xs font-bold">子应用消息</span>
          </div>

          <div className="flex-1 overflow-y-auto">
            {!summary && (
              <div className="text-slate-600 flex items-center justify-center h-full text-xs">
                等待子应用消息…
              </div>
            )}

            {summary && (
              <div className="p-3 space-y-3">
                <div className="font-mono text-[10px] text-violet-400">PREVISIT_SUMMARY_READY</div>

                <div>
                  <div className="mb-1 text-[10px] uppercase tracking-wide text-slate-500">
                    摘要文本
                  </div>
                  <div className="bg-slate-800 rounded p-2 text-[12px] leading-relaxed text-slate-200 whitespace-pre-wrap">
                    {summary.text}
                  </div>
                </div>

                <div>
                  <div className="mb-1 text-[10px] uppercase tracking-wide text-slate-500">
                    预览截图
                  </div>
                  <img
                    src={summary.imageUrl}
                    alt="预览截图"
                    className="border-slate-700 object-contain w-full border rounded"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
