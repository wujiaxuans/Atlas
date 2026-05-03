import { FileText, Folder, FolderPlus, Search } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

export function FileShelf() {
  const [files, setFiles] = useState<WorkspaceFile[]>([])
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [isAdding, setIsAdding] = useState(false)

  const loadFiles = useCallback(() => {
    setError('')
    return window.electron
      ?.listWorkspaceFiles()
      .then(setFiles)
      .catch(() => setError('读取工作区失败'))
  }, [])

  useEffect(() => {
    void loadFiles()
  }, [loadFiles])

  const handleAdd = useCallback(() => {
    setIsAdding(true)
    setError('')

    void window.electron
      ?.addWorkspacePaths()
      .then(setFiles)
      .catch(() => setError('添加文件失败'))
      .finally(() => setIsAdding(false))
  }, [])

  const filteredFiles = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return files

    return files.filter((file) => `${file.name} ${file.path}`.toLowerCase().includes(normalizedQuery))
  }, [files, query])

  const recentFile = files.find((file) => file.type === 'file')?.name ?? '-'

  return (
    <main className="grid min-h-0 flex-1 grid-cols-[300px_1fr]">
      <section className="flex min-h-0 flex-col border-r border-[var(--line)] bg-[rgba(232,230,223,0.012)] p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="atlas-label">FILES</div>
            <h2 className="mt-1 text-base text-[var(--ink)]">文件抽屉</h2>
          </div>
          <button
            className="grid h-9 w-9 place-items-center rounded-full border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)] hover:bg-[rgba(124,255,178,0.12)] disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isAdding}
            onClick={handleAdd}
            title="添加文件或文件夹"
          >
            <FolderPlus size={16} strokeWidth={1.5} />
          </button>
        </div>

        <label className="mt-4 flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--bg-elevated)] px-3 py-2">
          <Search size={15} className="text-[var(--ink-4)]" strokeWidth={1.5} />
          <input
            className="min-w-0 flex-1 bg-transparent text-xs text-[var(--ink)] outline-none placeholder:text-[var(--ink-4)]"
            placeholder="搜索文件或文件夹"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>

        <div className="atlas-scroll mt-4 min-h-0 flex-1 space-y-2 overflow-auto pr-1">
          {error && <div className="rounded-xl border border-[rgba(196,106,106,0.35)] bg-[rgba(196,106,106,0.08)] p-3 text-xs text-[var(--danger)]">{error}</div>}
          {!error && filteredFiles.length === 0 && (
            <div className="rounded-xl border border-[var(--line)] p-3 text-xs text-[var(--ink-4)]">没有匹配文件</div>
          )}
          {filteredFiles.map((file) => (
            <button
              key={file.id}
              className="w-full rounded-xl border border-[var(--line)] bg-[rgba(232,230,223,0.024)] p-3 text-left hover:border-[var(--accent-line)] hover:bg-[var(--accent-soft)]"
              onClick={() => window.electron?.openWorkspacePath(file.path).then(loadFiles)}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 text-[var(--ink-3)]">
                  {file.type === 'folder' ? <Folder size={16} strokeWidth={1.5} /> : <FileText size={16} strokeWidth={1.5} />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm text-[var(--ink)]">{file.name}</div>
                  <div className="mt-1 truncate text-[11px] text-[var(--ink-4)]">{file.path}</div>
                  <div className="mt-2 text-[10px] tracking-[0.08em] text-[var(--ink-4)]">OPENED {file.lastOpened}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="min-h-0 overflow-auto p-5">
        <div className="grid grid-cols-3 gap-3">
          <Stat label="ENTRIES" value={String(files.length)} />
          <Stat label="FILES" value={String(files.filter((file) => file.type === 'file').length)} />
          <Stat label="RECENT" value={recentFile} />
        </div>

        <div className="atlas-card mt-5 p-5">
          <div className="atlas-label">CONTEXT</div>
          <h3 className="mt-2 text-lg text-[var(--ink)]">当前交付策略</h3>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--ink-3)]">
            这里已经接到 Electron 的 workspace parser。添加文件会写入 default-workspace/files/INDEX.md，点击文件会调用系统默认应用打开。
          </p>
        </div>
      </section>
    </main>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="atlas-card min-w-0 p-4">
      <div className="atlas-label">{label}</div>
      <div className="mt-2 truncate text-sm text-[var(--ink)]">{value}</div>
    </div>
  )
}
