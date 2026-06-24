import { Header } from '../components/Header'

export default function DesktopPage() {
  return (
    <div className="flex flex-col h-screen bg-slate-100">
      <Header />
      <main className="flex-1 overflow-auto p-4" />
    </div>
  )
}
