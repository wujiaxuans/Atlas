import { useEffect, useState } from 'react'

type SettingsTab = 'profile' | 'config'
type SaveStatus = 'idle' | 'detecting' | 'saving' | 'saved' | 'error'

const settingsDefaults: WorkspaceSettings = {
  onboardingCompleted: false,
  chatStyle: '直接',
  dailyAvgHours: 4,
  learningPreference: '先拆目标，再用问题检查理解',
  outputLanguage: '简体中文',
  nickname: '',
  occupation: '',
  userDetails: '',
  todayStatusOptions: '悠闲 / 放松 / 小忙 / 累了 / 快寄了',
  workspacePath: './default-workspace',
  claudeCliPath: 'auto-detect',
  claudeEnv: '系统环境变量',
  claudeVariables: '',
  claudeModel: 'sonnet'
}

const modelOptions = [
  { value: 'sonnet', label: 'claude-sonnet-4-20250514' },
  { value: 'opus', label: 'claude-opus-4-20250514' }
]

function normalizeSettings(settings: Partial<WorkspaceSettings> | null | undefined): WorkspaceSettings {
  return {
    ...settingsDefaults,
    ...settings,
    chatStyle: String(settings?.chatStyle || settingsDefaults.chatStyle),
    dailyAvgHours: Number(settings?.dailyAvgHours || settingsDefaults.dailyAvgHours),
    learningPreference: String(settings?.learningPreference || ''),
    outputLanguage: String(settings?.outputLanguage || settingsDefaults.outputLanguage),
    nickname: String(settings?.nickname || ''),
    occupation: String(settings?.occupation || ''),
    userDetails: String(settings?.userDetails || ''),
    todayStatusOptions: String(settings?.todayStatusOptions || settingsDefaults.todayStatusOptions),
    workspacePath: String(settings?.workspacePath || settingsDefaults.workspacePath),
    claudeCliPath: String(settings?.claudeCliPath || settingsDefaults.claudeCliPath),
    claudeEnv: String(settings?.claudeEnv || settingsDefaults.claudeEnv),
    claudeVariables: String(settings?.claudeVariables || ''),
    claudeModel: String(settings?.claudeModel || settingsDefaults.claudeModel)
  }
}

export function SettingsPanel() {
  const [tab, setTab] = useState<SettingsTab>('profile')
  const [draft, setDraft] = useState<WorkspaceSettings>(settingsDefaults)
  const [status, setStatus] = useState<SaveStatus>('idle')
  const requiredReady = Boolean(draft.chatStyle.trim() && draft.dailyAvgHours > 0)

  useEffect(() => {
    if (!window.electron) return
    let cancelled = false

    void window.electron.getWorkspaceSettings()
      .then((settings) => {
        if (!cancelled) setDraft(normalizeSettings(settings))
      })
      .catch(() => {
        if (!cancelled) setStatus('error')
      })

    return () => {
      cancelled = true
    }
  }, [])

  function update(key: keyof WorkspaceSettings, value: string | number) {
    setStatus('idle')
    setDraft((current) => ({ ...current, [key]: value }))
  }

  async function detectClaude() {
    if (!window.electron) return
    setStatus('detecting')
    try {
      setDraft(normalizeSettings(await window.electron.detectClaudeConfig()))
      setStatus('idle')
    } catch {
      setStatus('error')
    }
  }

  async function save() {
    if (!requiredReady) return
    if (!window.electron) {
      setStatus('saved')
      return
    }

    setStatus('saving')
    try {
      setDraft(normalizeSettings(await window.electron.saveWorkspaceSettings(draft)))
      setStatus('saved')
    } catch {
      setStatus('error')
    }
  }

  return (
    <main className="settings-panel-page">
      <section className="settings-window settings-panel-embedded">
        <div className="settings-hd">
          <div>
            <div className="settings-title">SETTINGS</div>
          </div>
          <span className="settings-kicker">PROFILE / CLAUDE</span>
        </div>

        <div className="settings-shell">
          <div className="settings-tabs">
            <button className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')}>
              个性化
            </button>
            <button className={tab === 'config' ? 'active' : ''} onClick={() => setTab('config')}>
              配置
            </button>
          </div>

          <div className="settings-body">
            {tab === 'profile' ? (
              <div className="settings-grid">
                <label className="settings-field">
                  <span>AI 对话风格 *</span>
                  <select value={draft.chatStyle} onChange={(event) => update('chatStyle', event.target.value)}>
                    <option>直接</option>
                    <option>温和</option>
                    <option>苏格拉底式</option>
                  </select>
                </label>
                <label className="settings-field">
                  <span>平均每日学习/办公时长 *</span>
                  <input
                    type="number"
                    min={1}
                    max={16}
                    value={draft.dailyAvgHours}
                    onChange={(event) => update('dailyAvgHours', Number(event.target.value))}
                  />
                </label>
                <label className="settings-field">
                  <span>输出语言</span>
                  <select value={draft.outputLanguage} onChange={(event) => update('outputLanguage', event.target.value)}>
                    <option>简体中文</option>
                    <option>English</option>
                  </select>
                </label>
                <label className="settings-field">
                  <span>昵称</span>
                  <input value={draft.nickname} placeholder="用户昵称" onChange={(event) => update('nickname', event.target.value)} />
                </label>
                <label className="settings-field">
                  <span>职业</span>
                  <input value={draft.occupation} placeholder="职业" onChange={(event) => update('occupation', event.target.value)} />
                </label>
                <label className="settings-field span-2">
                  <span>学习偏好</span>
                  <input value={draft.learningPreference} onChange={(event) => update('learningPreference', event.target.value)} />
                </label>
                <label className="settings-field span-2">
                  <span>用户详情</span>
                  <textarea
                    value={draft.userDetails}
                    placeholder="兴趣、价值观、偏好，作为 Atlas 长期协作上下文"
                    onChange={(event) => update('userDetails', event.target.value)}
                  />
                </label>
                <label className="settings-field span-2">
                  <span>今日状态选项</span>
                  <input value={draft.todayStatusOptions} onChange={(event) => update('todayStatusOptions', event.target.value)} />
                </label>
              </div>
            ) : (
              <div className="settings-grid">
                <label className="settings-field span-2">
                  <span>Workspace 路径</span>
                  <input value={draft.workspacePath} onChange={(event) => update('workspacePath', event.target.value)} />
                </label>
                <label className="settings-field">
                  <span>Claude CLI 路径</span>
                  <input value={draft.claudeCliPath} onChange={(event) => update('claudeCliPath', event.target.value)} />
                </label>
                <label className="settings-field">
                  <span>Claude 模型</span>
                  <select value={draft.claudeModel} onChange={(event) => update('claudeModel', event.target.value)}>
                    {modelOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
                <label className="settings-field span-2">
                  <span>Claude 环境设置</span>
                  <input value={draft.claudeEnv} onChange={(event) => update('claudeEnv', event.target.value)} />
                </label>
                <label className="settings-field span-2">
                  <span>Claude 自定义环境变量</span>
                  <textarea
                    value={draft.claudeVariables}
                    placeholder="KEY=value，每行一条"
                    onChange={(event) => update('claudeVariables', event.target.value)}
                  />
                </label>
                <div className="settings-config-card">
                  <div>
                    <strong>自动检测</strong>
                    <span>{draft.claudeAvailable ? draft.claudeDetectedPath || 'Claude CLI 已配置' : 'CLI / 环境变量 / 可用模型'}</span>
                  </div>
                  <button onClick={detectClaude} disabled={status === 'detecting'}>
                    {status === 'detecting' ? '检测中' : '重新检测'}
                  </button>
                </div>
                <div className="settings-config-card">
                  <div>
                    <strong>Workspace 管理</strong>
                    <span>多 workspace 切换是 P2，此处先保留入口</span>
                  </div>
                  <button>管理</button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="settings-actions">
          <span>{status === 'error' ? '保存失败' : status === 'saving' ? 'saving' : requiredReady ? 'ready' : '必填项未完成'}</span>
          <button onClick={save} disabled={!requiredReady || status === 'saving'}>
            {status === 'saved' ? '已保存' : status === 'saving' ? '保存中' : '保存'}
          </button>
        </div>
      </section>
    </main>
  )
}
