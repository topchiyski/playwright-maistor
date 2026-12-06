// Runs after Claude Code edits or writes a file (.claude/settings.json, PostToolUse).
// For TypeScript and JavaScript files it runs ESLint with --fix, the project's only formatter.
// Problems ESLint cannot fix are sent back to Claude (exit code 2), so they are fixed before moving on.
// Any other file, or a file outside the project, is left alone. See docs/decisions/0015.
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const lintedExtensions = new Set(['.ts', '.mts', '.js', '.mjs']);

const inputChunks = [];
for await (const chunk of process.stdin) {
  inputChunks.push(chunk);
}

let filePath;
try {
  filePath = JSON.parse(Buffer.concat(inputChunks).toString('utf8'))?.tool_input?.file_path;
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

const eslintScriptPath = path.join(projectRoot, 'node_modules', 'eslint', 'bin', 'eslint.js');
const eslintRun = spawnSync(process.execPath, [eslintScriptPath, '--fix', '--no-warn-ignored', relativePath], { cwd: projectRoot, encoding: 'utf8' });
if (eslintRun.status !== 0) {
  process.stderr.write(`ESLint found problems it could not fix in ${relativePath}:\n${eslintRun.stdout}${eslintRun.stderr}`);
  process.exit(2);
}
