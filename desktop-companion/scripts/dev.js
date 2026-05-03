#!/usr/bin/env node
/** 解决 VS Code 的 ELECTRON_RUN_AS_NODE 问题 */

delete process.env.ELECTRON_RUN_AS_NODE;

const { spawn } = require('child_process');
const cmd = process.argv[2] || 'dev';
const command = process.platform === 'win32' ? 'cmd.exe' : 'npm';
const args = process.platform === 'win32'
  ? ['/d', '/s', '/c', 'npm', 'run', `_dev-${cmd}`]
  : ['run', `_dev-${cmd}`];

const child = spawn(command, args, {
  stdio: 'inherit',
  env: process.env,
  cwd: process.cwd()
});

child.on('close', (code) => process.exit(code));
child.on('error', (err) => { console.error('Failed:', err); process.exit(1); });
