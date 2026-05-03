import { useEffect, useState } from 'react'
import { Button } from '../ui/button'
import { Field } from '../ui/field'
import { Input } from '../ui/input'
import { Select } from '../ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs'
import { Textarea } from '../ui/textarea'

type SettingsTab = 'profile' | 'config'
type SaveStatus = 'idle' | 'detecting' | 'saving' | 'saved' | 'error'
type ValidationState = {
  status: 'untested' | 'testing' | 'ok' | 'error'
  result?: ClaudeConfigValidationResult
}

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
  claudeModel: 'default'
}

const modelOptions = [
  { value: 'default', label: 'default' },
  { value: 'claude-sonnet-4-20250514', label: 'claude-sonnet-4-20250514' },
  { value: 'claude-opus-4-20250514', label: 'claude-opus-4-20250514' },
  { value: 'custom', label: 'custom' }
]

const presetModels = new Set(modelOptions.filter((option) => option.value !== 'custom').map((option) => option.value))

function modelPreset(value: string): string {
  return presetModels.has(value) ? value : 'custom'
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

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
  const [validation, setValidation] = useState<ValidationState>({ status: 'untested' })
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
    if (key === 'claudeCliPath' || key === 'claudeModel' || key === 'claudeVariables') {
      setValidation({ status: 'untested' })
    }
    setDraft((current) => ({ ...current, [key]: value }))
  }

  function updateModelPreset(value: string) {
    setStatus('idle')
    setValidation({ status: 'untested' })
    setDraft((current) => ({
      ...current,
      claudeModel: value === 'custom'
        ? presetModels.has(current.claudeModel) ? '' : current.claudeModel
        : value
    }))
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

  async function validateClaude() {
    if (!window.electron) return
    setValidation({ status: 'testing' })
    try {
      const result = await window.electron.validateClaudeConfig(draft)
      setValidation({ status: result.ok ? 'ok' : 'error', result })
    } catch (error) {
      setValidation({ status: 'error', result: { ok: false, error: errorMessage(error) } })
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

        <Tabs value={tab} onValueChange={(value) => setTab(value as SettingsTab)} className="settings-shell">
          <TabsList className="settings-tabs" aria-label="设置分类">
            <TabsTrigger value="profile">
              个性化
            </TabsTrigger>
            <TabsTrigger value="config">
              配置
            </TabsTrigger>
          </TabsList>

          <div className="settings-body">
            <TabsContent value="profile">
              <div className="settings-grid">
                <Field label="AI 对话风格 *">
                  <Select value={draft.chatStyle} onChange={(event) => update('chatStyle', event.target.value)}>
                    <option>直接</option>
                    <option>温和</option>
                    <option>苏格拉底式</option>
                  </Select>
                </Field>
                <Field label="平均每日学习/办公时长 *">
                  <Input
                    type="number"
                    min={1}
                    max={16}
                    value={draft.dailyAvgHours}
                    onChange={(event) => update('dailyAvgHours', Number(event.target.value))}
                  />
                </Field>
                <Field label="输出语言">
                  <Select value={draft.outputLanguage} onChange={(event) => update('outputLanguage', event.target.value)}>
                    <option>简体中文</option>
                    <option>English</option>
                  </Select>
                </Field>
                <Field label="昵称">
                  <Input value={draft.nickname} placeholder="用户昵称" onChange={(event) => update('nickname', event.target.value)} />
                </Field>
                <Field label="职业">
                  <Input value={draft.occupation} placeholder="职业" onChange={(event) => update('occupation', event.target.value)} />
                </Field>
                <Field label="学习偏好" className="span-2">
                  <Input value={draft.learningPreference} onChange={(event) => update('learningPreference', event.target.value)} />
                </Field>
                <Field label="用户详情" className="span-2">
                  <Textarea
                    value={draft.userDetails}
                    placeholder="兴趣、价值观、偏好，作为 Atlas 长期协作上下文"
                    onChange={(event) => update('userDetails', event.target.value)}
                  />
                </Field>
                <Field label="今日状态选项" className="span-2">
                  <Input value={draft.todayStatusOptions} onChange={(event) => update('todayStatusOptions', event.target.value)} />
                </Field>
              </div>
            </TabsContent>
            <TabsContent value="config">
              <div className="settings-grid">
                <Field label="Workspace 路径" className="span-2">
                  <Input value={draft.workspacePath} onChange={(event) => update('workspacePath', event.target.value)} />
                </Field>
                <Field label="Claude CLI 路径">
                  <Input value={draft.claudeCliPath} onChange={(event) => update('claudeCliPath', event.target.value)} />
                </Field>
                <Field label="Claude 模型">
                  <Select value={modelPreset(draft.claudeModel)} onChange={(event) => updateModelPreset(event.target.value)}>
                    {modelOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </Select>
                </Field>
                {modelPreset(draft.claudeModel) === 'custom' && (
                  <Field label="自定义模型">
                    <Input value={draft.claudeModel} placeholder="例如 deepseek-v4-pro" onChange={(event) => update('claudeModel', event.target.value)} />
                  </Field>
                )}
                <Field label="Claude 环境设置" className="span-2">
                  <Input value={draft.claudeEnv} onChange={(event) => update('claudeEnv', event.target.value)} />
                </Field>
                <Field label="Claude 自定义环境变量" className="span-2">
                  <Textarea
                    value={draft.claudeVariables}
                    placeholder="KEY=value，每行一条"
                    onChange={(event) => update('claudeVariables', event.target.value)}
                  />
                </Field>
                <div className="settings-config-card">
                  <div>
                    <strong>Runtime</strong>
                    <span>{draft.claudeAvailable ? draft.claudeDetectedPath || 'Claude CLI 已配置' : 'CLI / 环境变量 / 可用模型'}</span>
                  </div>
                  <Button variant="primary" size="sm" onClick={detectClaude} disabled={status === 'detecting'}>
                    {status === 'detecting' ? '检测中' : '重新检测'}
                  </Button>
                </div>
                <div className="settings-config-card">
                  <div>
                    <strong>测试连接</strong>
                    <span>
                      {validation.status === 'testing'
                        ? 'SDK query testing'
                        : validation.status === 'ok'
                          ? `${validation.result?.resolvedPath || 'resolved'} / ${validation.result?.model || 'default'} / ${validation.result?.sdkSessionId || 'session ok'}`
                          : validation.status === 'error'
                            ? validation.result?.error || '测试失败'
                        : '未验证'}
                    </span>
                  </div>
                  <Button variant="primary" size="sm" onClick={validateClaude} disabled={validation.status === 'testing'}>
                    {validation.status === 'testing' ? '测试中' : '测试连接'}
                  </Button>
                </div>
              </div>
            </TabsContent>
          </div>
        </Tabs>

        <div className="settings-actions">
          <span>{status === 'error' ? '保存失败' : status === 'saving' ? 'saving' : requiredReady ? 'ready' : '必填项未完成'}</span>
          <Button variant="primary" onClick={save} disabled={!requiredReady || status === 'saving'}>
            {status === 'saved' ? '已保存' : status === 'saving' ? '保存中' : '保存'}
          </Button>
        </div>
      </section>
    </main>
  )
}
