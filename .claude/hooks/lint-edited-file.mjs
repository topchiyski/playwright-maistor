// Runs after Claude Code edits or writes a file (.claude/settings.json, PostToolUse).
// For TypeScript and JavaScript files it runs ESLint with --fix, the project's only formatter.
// Problems ESLint cannot fix are sent back to Claude (exit code 2), so they are fixed before moving on.
// Any other file, or a file outside the project, is left alone. See docs/decisions/0015.
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const lintedExtensions = new Set(['.ts', '.mts', '.js', '.mjs']);

const chunks = [];
for await (const chunk of process.stdin) {
  chunks.push(chunk);
}

let filePath;
try {
  filePath = JSON.parse(Buffer.concat(chunks).toString('utf8'))?.tool_input?.file_path;
} catch {
  process.exit(0);
}

const projectRoot = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
if (typeof filePath !== 'string' || !lintedExtensions.has(path.extname(filePath))) {
  process.exit(0);
}
const relativePath = path.relative(projectRoot, path.resolve(projectRoot, filePath));
if (relativePath.startsWith('..') || path.isAbsolute(relativePath) || relativePath.split(path.sep).includes('node_modules')) {
  process.exit(0);
}

const eslint = path.join(projectRoot, 'node_modules', 'eslint', 'bin', 'eslint.js');
const result = spawnSync(process.execPath, [eslint, '--fix', '--no-warn-ignored', relativePath], { cwd: projectRoot, encoding: 'utf8' });
if (result.status !== 0) {
  process.stderr.write(`ESLint found problems it could not fix in ${relativePath}:\n${result.stdout}${result.stderr}`);
  process.exit(2);
}
