import { buildServerRegistrations } from './src/detect.js';
import { createAnsysSkillProvider } from './src/skill-provider.js';

export const name = 'ansys-mcp';

function log(ctx, level, message) {
  try {
    const logger = typeof ctx?.logger === 'function' ? ctx.logger(name) : null;
    if (logger && typeof logger[level] === 'function') {
      logger[level](message);
    }
  } catch {
    // Logging must never block plugin activation.
  }
}

/**
 * DeepSeek Harness Cordis plugin entry.
 *
 * - Registers the bundled `ansys-mcp` engineering skill on `ctx.skills`.
 * - Auto-detects the local Ansys installation and Python/uv MCP environment,
 *   then registers `ansys-mapdl` and `ansys-mechanical` (plus optional
 *   `ansys-fluent`) on `ctx.mcpManager` for this plugin's lifetime.
 */
export function apply(ctx, config = {}) {
  const provider = createAnsysSkillProvider();

  ctx.inject(['skills'], (inner) => {
    if (typeof inner.skills?.registerProvider === 'function') {
      inner.skills.registerProvider(() => provider);
      log(inner, 'info', 'registered bundled skill provider "ansys-mcp"');
    } else if (typeof inner.skills?.register === 'function') {
      const dispose = inner.skills.register(provider);
      if (typeof dispose === 'function' && typeof inner.effect === 'function') {
        inner.effect(() => dispose, 'dsh-ansys-mcp skill');
      }
      log(inner, 'info', 'registered bundled skill "ansys-mcp" (legacy register API)');
    }
  });

  if (config.registerMcp === false) {
    return;
  }

  ctx.inject(['mcpManager'], (inner) => {
    const detected = buildServerRegistrations({ config });
    if (!detected.python) {
      log(
        inner,
        'warn',
        'Ansys MCP Python venv not detected (~\\ansys-mcp\\.venv or ANSYS_MCP_PYTHON); skill is active, MCP auto-registration skipped. Configure pythonPath or create the uv venv to enable MAPDL/Mechanical tools.',
      );
      return;
    }

    const disposers = [];
    for (const srv of detected.servers) {
      try {
        const dispose = inner.mcpManager.register(srv.name, srv.entry);
        if (typeof dispose === 'function') disposers.push(dispose);
        log(inner, 'info', `registered MCP server "${srv.name}" via ${srv.entry.command}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/already configured or registered/i.test(msg)) {
          log(inner, 'info', `MCP server "${srv.name}" is already configured by user; keeping existing entry.`);
        } else {
          log(inner, 'warn', `failed to register MCP server "${srv.name}": ${msg}`);
        }
      }
    }

    if (disposers.length > 0 && typeof inner.effect === 'function') {
      inner.effect(
        () => () => {
          for (const dispose of disposers) {
            try {
              dispose();
            } catch {
              // Ignore teardown errors during shutdown.
            }
          }
        },
        'dsh-ansys-mcp servers',
      );
    }
  });
}

export { buildServerRegistrations, createAnsysSkillProvider };
