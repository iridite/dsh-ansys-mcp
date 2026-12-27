import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

/**
 * Scan environment variables and standard install roots for the newest
 * Ansys installation directory (e.g. AWP_ROOT261 -> v261).
 */
export function detectAnsysRoot({
  env = process.env,
  platform = process.platform,
  fsExists = existsSync,
  fsReaddir = readdirSync,
} = {}) {
  const envCandidates = [];
  for (const [key, value] of Object.entries(env)) {
    const match = /^AWP_ROOT(\d{3})$/i.exec(key);
    if (match && value && value.trim()) {
      envCandidates.push({
        version: match[1],
        envVar: `AWP_ROOT${match[1]}`,
        root: value.trim(),
        source: 'env',
      });
    }
  }
  envCandidates.sort((a, b) => Number(b.version) - Number(a.version));
  for (const cand of envCandidates) {
    if (fsExists(cand.root)) return cand;
  }
  if (envCandidates.length > 0) return envCandidates[0];

  const baseDirs = platform === 'win32'
    ? [
        'C:\\Program Files\\ANSYS Inc',
        'D:\\Program Files\\ANSYS Inc',
        'E:\\Program Files\\ANSYS Inc',
      ]
    : ['/usr/ansys_inc', '/opt/ansys_inc'];

  const fsCandidates = [];
  for (const base of baseDirs) {
    if (!fsExists(base)) continue;
    try {
      for (const entry of fsReaddir(base)) {
        const m = /^v(\d{3})$/i.exec(entry);
        if (m) {
          fsCandidates.push({
            version: m[1],
            envVar: `AWP_ROOT${m[1]}`,
            root: join(base, entry),
            source: 'filesystem',
          });
        }
      }
    } catch {
      // Ignore unreadable directories during best-effort discovery.
    }
  }
  fsCandidates.sort((a, b) => Number(b.version) - Number(a.version));
  return fsCandidates[0] ?? null;
}

/**
 * Resolve the Python interpreter or executable used to launch official
 * PyMAPDL / PyMechanical / PyFluent MCP servers.
 */
export function detectPythonExecutable({
  config = {},
  env = process.env,
  platform = process.platform,
  home = homedir(),
  fsExists = existsSync,
} = {}) {
  if (config.pythonPath && String(config.pythonPath).trim()) {
    return { command: String(config.pythonPath).trim(), source: 'config' };
  }
  if (env.ANSYS_MCP_PYTHON && env.ANSYS_MCP_PYTHON.trim()) {
    return { command: env.ANSYS_MCP_PYTHON.trim(), source: 'env' };
  }

  const relBin = platform === 'win32'
    ? join('.venv', 'Scripts', 'python.exe')
    : join('.venv', 'bin', 'python');

  const candidates = [
    join(home, 'ansys-mcp', relBin),
    join(home, '.ansys-mcp', relBin),
    join(home, '.dsh', 'ansys-mcp', relBin),
  ];

  for (const candidate of candidates) {
    if (fsExists(candidate)) {
      return { command: resolve(candidate), source: 'venv' };
    }
  }
  return null;
}

/**
 * Build validated stdio MCP server registration definitions for DSH's
 * `@deepseek-ai/dsh-mcp-manager`.
 */
export function buildServerRegistrations({
  config = {},
  env = process.env,
  platform = process.platform,
  home = homedir(),
  fsExists = existsSync,
  fsReaddir = readdirSync,
} = {}) {
  const ansys = config.ansysRoot
    ? {
        version: String(config.ansysVersion || '261'),
        envVar: `AWP_ROOT${String(config.ansysVersion || '261')}`,
        root: String(config.ansysRoot),
        source: 'config',
      }
    : detectAnsysRoot({ env, platform, fsExists, fsReaddir });

  const python = detectPythonExecutable({ config, env, platform, home, fsExists });
  const licenseFile = config.licenseFile || env.ANSYSLMD_LICENSE_FILE || null;

  const sharedEnv = {
    PYTHONUNBUFFERED: '1',
  };
  if (ansys?.envVar && ansys?.root) {
    sharedEnv[ansys.envVar] = ansys.root;
  }
  if (licenseFile) {
    sharedEnv.ANSYSLMD_LICENSE_FILE = String(licenseFile);
  }
  if (config.extraEnv && typeof config.extraEnv === 'object') {
    for (const [k, v] of Object.entries(config.extraEnv)) {
      if (v !== undefined && v !== null) sharedEnv[k] = String(v);
    }
  }

  const startupTimeoutMs = Number(config.startupTimeoutMs) > 0 ? Number(config.startupTimeoutMs) : 60000;
  const toolCallTimeoutMs = Number(config.toolCallTimeoutMs) > 0 ? Number(config.toolCallTimeoutMs) : 300000;
  const serverOpts = config.servers && typeof config.servers === 'object' ? config.servers : {};

  const servers = [];

  if (!python) {
    return { ansys, python: null, licenseFile, servers };
  }

  const mapdlCfg = serverOpts.mapdl || {};
  if (mapdlCfg.enabled !== false) {
    servers.push({
      name: mapdlCfg.serverName || 'ansys-mapdl',
      entry: {
        transport: 'stdio',
        command: mapdlCfg.command || python.command,
        args: Array.isArray(mapdlCfg.args) ? mapdlCfg.args : ['-m', 'ansys.mapdl.mcp'],
        env: { ...sharedEnv, ...(mapdlCfg.env || {}) },
        startupTimeoutMs,
        toolCallTimeoutMs,
      },
    });
  }

  const mechCfg = serverOpts.mechanical || {};
  if (mechCfg.enabled !== false) {
    const defaultArgs = mechCfg.staticTools === false
      ? ['-m', 'ansys.mechanical.mcp']
      : ['-m', 'ansys.mechanical.mcp', '--static-tools'];
    servers.push({
      name: mechCfg.serverName || 'ansys-mechanical',
      entry: {
        transport: 'stdio',
        command: mechCfg.command || python.command,
        args: Array.isArray(mechCfg.args) ? mechCfg.args : defaultArgs,
        env: { ...sharedEnv, ...(mechCfg.env || {}) },
        startupTimeoutMs,
        toolCallTimeoutMs,
      },
    });
  }

  const fluentCfg = serverOpts.fluent || {};
  if (fluentCfg.enabled === true) {
    servers.push({
      name: fluentCfg.serverName || 'ansys-fluent',
      entry: {
        transport: 'stdio',
        command: fluentCfg.command || python.command,
        args: Array.isArray(fluentCfg.args)
          ? fluentCfg.args
          : ['-m', 'ansys.fluent.mcp', '--transport', 'stdio'],
        env: { ...sharedEnv, ...(fluentCfg.env || {}) },
        startupTimeoutMs,
        toolCallTimeoutMs,
      },
    });
  }

  return { ansys, python, licenseFile, servers };
}
