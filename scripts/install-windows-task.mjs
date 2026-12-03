import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(import.meta.dirname, '..');

const CHANNEL_TASKS = {
  bruno: {
    taskName: 'ShortsStudio-Bruno-DailyAuto',
    scheduleTime: '18:30',
    launcherCmd: path.join(ROOT, 'scripts', 'run-daily-auto.cmd'),
    npmScript: 'daily-auto',
    logPrefix: 'daily',
  },
  qps: {
    taskName: 'ShortsStudio-QPS-DailyAuto',
    scheduleTime: '13:00',
    launcherCmd: path.join(ROOT, 'scripts', 'run-daily-auto-qps.cmd'),
    npmScript: 'daily-auto:qps',
    logPrefix: 'daily-qps',
  },
};

export function installWindowsTask(channel = 'bruno') {
  const cfg = CHANNEL_TASKS[channel] || CHANNEL_TASKS.bruno;
  fs.mkdirSync(path.join(ROOT, 'logs'), { recursive: true });

  const cmdContent = [
    '@echo off',
    `cd /d "${ROOT}"`,
    'for /f %%i in (\'powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd"\') do set TODAY=%%i',
    'if not exist logs mkdir logs',
    `call npm run ${cfg.npmScript} >> "logs\\scheduler-${channel}-%TODAY%.log" 2>&1`,
    '',
  ].join('\r\n');
  fs.writeFileSync(cfg.launcherCmd, cmdContent, 'utf8');

  console.log(`=== INSTALANDO TAREA PROGRAMADA DE WINDOWS [${channel.toUpperCase()}] (${cfg.scheduleTime} HS DIARIO) ===`);
  console.log(`Tarea:     ${cfg.taskName}`);
  console.log(`Horario:   Todos los días a las ${cfg.scheduleTime} hs`);
  console.log(`Launcher:  ${cfg.launcherCmd}`);
  console.log(`Logs:      ${path.join(ROOT, 'logs', `${cfg.logPrefix}-YYYY-MM-DD.log`)}`);

  const createArgs = [
    '/Create',
    '/F',
    '/SC', 'DAILY',
    '/ST', cfg.scheduleTime,
    '/TN', cfg.taskName,
    '/TR', `"${cfg.launcherCmd}"`,
  ];

  const res = spawnSync('schtasks.exe', createArgs, { encoding: 'utf8' });
  if (res.stdout) console.log(res.stdout.trim());
  if (res.stderr) console.error(res.stderr.trim());

  if (res.status !== 0) {
    throw new Error(`schtasks.exe devolvió código ${res.status}.`);
  }

  console.log('\nVerificando tarea registrada en Windows Task Scheduler:');
  const query = spawnSync('schtasks.exe', ['/Query', '/TN', cfg.taskName, '/V', '/FO', 'LIST'], { encoding: 'utf8' });
  const importantLines = (query.stdout || '')
    .split(/\r?\n/)
    .filter((l) => /TaskName|Nombre de tarea|Next Run|Próxima|Status|Estado|Schedule|Programación|Task To Run|Tarea que se ejecutará|Start Time|Hora de inicio/i.test(l));
  importantLines.forEach((l) => console.log(`  ${l.trim()}`));

  console.log(`\n[OK] Piloto automático diario [${channel.toUpperCase()}] activado en Windows (${cfg.scheduleTime} hs todos los días).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const flag = process.argv.find((a) => a.startsWith('--channel='));
  const ch = flag && flag.slice('--channel='.length).trim().toLowerCase() === 'qps' ? 'qps' : 'bruno';
  installWindowsTask(ch);
}
