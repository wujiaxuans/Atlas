export const mockFiles = [
  { id: 'f001', name: 'PRD.md', type: 'file', path: 'E:\\tx_AIProduct\\PRD.md', lastOpened: '刚刚' },
  { id: 'f002', name: 'desktop-companion', type: 'folder', path: 'E:\\tx_AIProduct\\desktop-companion', lastOpened: '12 分钟前' },
  { id: 'f003', name: 'default-workspace', type: 'folder', path: 'E:\\tx_AIProduct\\default-workspace', lastOpened: '昨天' }
]

export const mockTasks = [
  {
    id: 't001',
    title: '重构桌面 AI 工作台 PRD',
    status: 'done',
    nextAction: '根据新版 PRD 拆 P0 界面',
    files: 1,
    updatedAt: '18:42',
    summary: '产品方向已从 AI 伙伴调整为桌面 AI 工作台。'
  },
  {
    id: 't002',
    title: '完成 P0 静态界面壳',
    status: 'doing',
    nextAction: '搭出 Mini Dock、文件抽屉和任务看板',
    files: 2,
    updatedAt: '19:10',
    summary: '先用假数据验证核心交互,暂不接 Claude。'
  },
  {
    id: 't003',
    title: '设计 Gentle Nudge 交互',
    status: 'todo',
    nextAction: '把 Pending Question 映射到小窗提醒',
    files: 0,
    updatedAt: '未开始',
    summary: '小窗展示问题、忽略、快捷回复和自定义入口。'
  },
  {
    id: 't004',
    title: '补 workspace markdown 样例',
    status: 'todo',
    nextAction: '新增 files、tasks、sessions 样例',
    files: 0,
    updatedAt: '未开始',
    summary: '让 UI 后续能从 markdown 中读取真实数据。'
  }
]

export const mockMessages = [
  {
    role: 'assistant',
    text: '我已经看到当前工作台里有 PRD 和工程目录。要不要先把 P0 任务拆到看板里?'
  },
  {
    role: 'user',
    text: '先做一个能点击的低保真界面。'
  },
  {
    role: 'assistant',
    text: '好,我会先搭 Mini Dock、文件抽屉、任务看板和大窗口聊天区,暂时使用假数据。'
  }
]
