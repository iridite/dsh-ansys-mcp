import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const SKILL_NAME = 'ansys-mcp';
export const SKILL_DIR = join(HERE, '..', 'skills', SKILL_NAME);
export const SKILL_FILE = join(SKILL_DIR, 'SKILL.md');
// Matches @deepseek-ai/dsh-skill BUNDLED_SKILL_RANK so user-local skills (rank 400) can override cleanly.
export const BUNDLED_SKILL_RANK = 600;

/**
 * Strip YAML frontmatter and extract the description scalar cleanly.
 */
export function parseSkillDocument(raw) {
  const text = String(raw ?? '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (!text.startsWith('---\n')) {
    return { name: SKILL_NAME, description: '', body: text };
  }
  const end = text.indexOf('\n---', 3);
  if (end === -1) {
    return { name: SKILL_NAME, description: '', body: text };
  }
  const front = text.slice(4, end);
  const after = text.indexOf('\n', end + 4);
  const body = after === -1 ? '' : text.slice(after + 1).replace(/^\n+/, '');

  let parsedName = SKILL_NAME;
  let description = '';
  const lines = front.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.startsWith('name:')) {
      parsedName = line.slice(5).trim().replace(/^['"]|['"]$/g, '') || SKILL_NAME;
    } else if (line.startsWith('description:')) {
      const rest = line.slice(12).trim();
      if (rest === '>' || rest === '>-' || rest === '|' || rest === '|-') {
        const block = [];
        while (i + 1 < lines.length && /^[ \t]+/.test(lines[i + 1])) {
          i += 1;
          block.push(lines[i].trim());
        }
        description = block.join(rest.startsWith('>') ? ' ' : '\n').trim();
      } else {
        description = rest.replace(/^['"]|['"]$/g, '');
      }
    }
  }
  return { name: parsedName, description, body };
}

/**
 * Create a DSH `SkillProvider` matching `@deepseek-ai/dsh-skill` (0.3+ / 0.4+)
 * with an absolute `resourceBase` so relative `references/` and `scripts/` links
 * resolve regardless of process cwd.
 */
export function createAnsysSkillProvider({
  skillDir = SKILL_DIR,
  skillFile = SKILL_FILE,
  providerName = 'dsh-ansys-mcp',
  rank = BUNDLED_SKILL_RANK,
} = {}) {
  const initial = parseSkillDocument(readFileSync(skillFile, 'utf8'));
  const resourceBase = { kind: 'directory', path: skillDir };
  const invocation = { modelInvocable: true, userInvocable: true };
  const candidate = {
    name: initial.name,
    description: initial.description,
    invocation,
    provider: providerName,
    source: 'bundled',
    resourceBase,
    rank,
    locator: { path: skillFile, directory: skillDir },
  };

  return {
    name: providerName,
    async list() {
      return [candidate];
    },
    async get() {
      const latest = parseSkillDocument(await readFile(skillFile, 'utf8'));
      return {
        name: latest.name,
        description: latest.description,
        invocation,
        provider: providerName,
        source: 'bundled',
        resourceBase,
        content: latest.body,
      };
    },
  };
}
