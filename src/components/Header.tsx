export function Header() {
  return (
    <header className="h-14 bg-gradient-to-r from-slate-900 to-blue-900 flex items-center flex-shrink-0 gap-4 px-4 text-white shadow-lg">
      <div className="flex items-center gap-2">
        <i className="fa-solid fa-layer-group text-lg text-blue-400" />
        <div>
          <div className="text-sm font-bold leading-tight">一分三科面料组</div>
          <div className="text-[10px] text-blue-300 leading-tight">智能录入系统</div>
        </div>
      </div>
    </header>
  )
}
