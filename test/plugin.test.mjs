import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  name as pluginName,
  apply,
  buildServerRegistrations,
  createAnsysSkillProvider,
} from '../index.js';
import { detectAnsysRoot, detectPythonExecutable } from '../src/detect.js';
import { parseSkillDocument, BUNDLED_SKILL_RANK } from '../src/skill-provider.js';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = join(ROOT, '..');

test('detectAnsysRoot picks highest AWP_ROOT version from env', () => {
  const res = detectAnsysRoot({
    env: {
      AWP_ROOT242: 'C:\\Program Files\\ANSYS Inc\\v242',
      AWP_ROOT261: 'E:\\ANSYS\\v261',
      AWP_ROOT252: 'C:\\Program Files\\ANSYS Inc\\v252',
    },
    platform: 'win32',
    fsExists: (p) => p === 'E:\\ANSYS\\v261',
  });
  assert.equal(res.version, '261');
  assert.equal(res.envVar, 'AWP_ROOT261');
  assert.equal(res.root, 'E:\\ANSYS\\v261');
});

test('detectPythonExecutable respects config > env > default venv precedence', () => {
  const fromConfig = detectPythonExecutable({
    config: { pythonPath: 'C:\\custom\\python.exe' },
    env: { ANSYS_MCP_PYTHON: 'C:\\env\\python.exe' },
    fsExists: () => true,
  });
  assert.equal(fromConfig.command, 'C:\\custom\\python.exe');
  assert.equal(fromConfig.source, 'config');

  const fromEnv = detectPythonExecutable({
    config: {},
    env: { ANSYS_MCP_PYTHON: 'C:\\env\\python.exe' },
    fsExists: () => true,
  });
  assert.equal(fromEnv.command, 'C:\\env\\python.exe');
  assert.equal(fromEnv.source, 'env');

  const fromVenv = detectPythonExecutable({
    config: {},
    env: {},
    platform: 'win32',
    home: 'C:\\Users\\Alice',
    fsExists: (p) => p.includes('ansys-mcp'),
  });
  assert.equal(fromVenv.source, 'venv');
  assert.match(fromVenv.command, /ansys-mcp/);
});

test('buildServerRegistrations generates mapdl + mechanical by default and optional fluent', () => {
  const res = buildServerRegistrations({
    config: {
      pythonPath: 'C:\\Users\\Alice\\ansys-mcp\\.venv\\Scripts\\python.exe',
      servers: { fluent: { enabled: true } },
    },
    env: {
      AWP_ROOT261: 'E:\\ANSYS\\v261',
      ANSYSLMD_LICENSE_FILE: '1055@localhost',
    },
    fsExists: () => true,
  });
  assert.equal(res.servers.length, 3);
  const byName = Object.fromEntries(res.servers.map((s) => [s.name, s.entry]));
  assert.deepEqual(byName['ansys-mapdl'].args, ['-m', 'ansys.mapdl.mcp']);
  assert.deepEqual(byName['ansys-mechanical'].args, ['-m', 'ansys.mechanical.mcp', '--static-tools']);
  assert.deepEqual(byName['ansys-fluent'].args, ['-m', 'ansys.fluent.mcp', '--transport', 'stdio']);
  assert.equal(byName['ansys-mapdl'].env.AWP_ROOT261, 'E:\\ANSYS\\v261');
  assert.equal(byName['ansys-mapdl'].env.ANSYSLMD_LICENSE_FILE, '1055@localhost');
  assert.equal(byName['ansys-mapdl'].env.PYTHONUNBUFFERED, '1');
});

test('bundled skill provider parses SKILL.md cleanly and exposes absolute resourceBase', async () => {
  const provider = createAnsysSkillProvider();
  const list = await provider.list();
  assert.equal(list.length, 1);
  assert.equal(list[0].name, 'ansys-mcp');
  assert.equal(list[0].rank, BUNDLED_SKILL_RANK);
  assert.equal(list[0].source, 'bundled');
  assert.equal(list[0].resourceBase.kind, 'directory');
  assert.ok(existsSync(join(list[0].resourceBase.path, 'references', 'mapdl-workflow.md')));
  assert.ok(existsSync(join(list[0].resourceBase.path, 'references', 'mechanical-workflow.md')));
  assert.ok(existsSync(join(list[0].resourceBase.path, 'references', 'biomechanics-workflow.md')));
  assert.ok(existsSync(join(list[0].resourceBase.path, 'references', 'windows-traps-and-ops.md')));
  assert.ok(existsSync(join(list[0].resourceBase.path, 'scripts', 'ansys_health_check.ps1')));
  assert.ok(existsSync(join(list[0].resourceBase.path, 'scripts', 'cleanup_ansys_orphans.ps1')));

  const full = await provider.get(list[0]);
  assert.match(full.content, /Ansys MCP Workflow/);
  assert.ok(!full.content.startsWith('---'), 'frontmatter should be stripped from body');
  assert.ok(full.description.length > 50);
});

test('apply() registers skill provider, registers MCP servers, tolerates duplicates, and disposes cleanly', () => {
  assert.equal(pluginName, 'ansys-mcp');
  const registeredProviders = [];
  const registeredServers = new Map();
  const cleanups = [];
  const logs = [];

  const mockCtx = {
    logger: () => ({
      info: (m) => logs.push(['info', m]),
      warn: (m) => logs.push(['warn', m]),
    }),
    effect(fn) {
      const cleanup = fn();
      if (typeof cleanup === 'function') cleanups.push(cleanup);
    },
    inject(deps, cb) {
      const inner = {
        ...mockCtx,
        skills: {
          registerProvider(factory) {
            registeredProviders.push(factory());
          },
        },
        mcpManager: {
          register(srvName, entry) {
            if (registeredServers.has(srvName)) {
              throw new Error(`mcp-manager: server "${srvName}" is already configured or registered`);
            }
            registeredServers.set(srvName, entry);
            return () => registeredServers.delete(srvName);
          },
        },
      };
      cb(inner);
    },
  };

  // Pre-seed ansys-mapdl to verify duplicate-name tolerance
  registeredServers.set('ansys-mapdl', { transport: 'stdio', command: 'existing' });

  apply(mockCtx, {
    pythonPath: '/opt/ansys-mcp/.venv/bin/python',
    ansysRoot: '/usr/ansys_inc/v261',
    ansysVersion: '261',
  });

  assert.equal(registeredProviders.length, 1);
  assert.equal(registeredServers.get('ansys-mapdl').command, 'existing');
  assert.equal(registeredServers.get('ansys-mechanical').command, '/opt/ansys-mcp/.venv/bin/python');

  for (const fn of cleanups) fn();
  assert.equal(registeredServers.has('ansys-mechanical'), false);
  assert.equal(registeredServers.get('ansys-mapdl').command, 'existing');
});

test('package.json and market/index.json meet DSH bundle metadata requirements', () => {
  const pkg = JSON.parse(readFileSync(join(PKG_ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.name, 'dsh-ansys-mcp');
  assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml');
  assert.ok(existsSync(join(PKG_ROOT, 'cordis.patch.yml')));
  assert.ok(existsSync(join(PKG_ROOT, 'locale', 'en.json')));
  assert.ok(existsSync(join(PKG_ROOT, 'locale', 'zh.json')));
  assert.ok(existsSync(join(PKG_ROOT, 'assets', 'icon.svg')));
  assert.ok(existsSync(join(PKG_ROOT, 'assets', 'icon-180.png')));

  const idx = JSON.parse(readFileSync(join(PKG_ROOT, 'market', 'index.json'), 'utf8'));
  assert.equal(idx.format, 1);
  assert.equal(idx.plugins[0].name, 'dsh-ansys-mcp');
  assert.equal(idx.plugins[0].versions[0].version, pkg.version);
});

test('parseSkillDocument strips BOM and CRLF', () => {
  const parsed = parseSkillDocument('\uFEFF---\r\nname: demo\r\ndescription: >-\r\n  line one\r\n  line two\r\n---\r\n# Body\r\n');
  assert.equal(parsed.name, 'demo');
  assert.equal(parsed.description, 'line one line two');
  assert.equal(parsed.body, '# Body\n');
});
