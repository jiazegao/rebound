/**
 * Which workspace an organization's key is used in. A key made for one workspace needs none of this.
 *
 * The id comes from the REBOUND_ANTHROPIC_WORKSPACE_ID environment variable, or from the file where
 * `npm run gen:key` remembers the workspace it found. An id is no secret, but it names the account, so the
 * file is in the bank folder (ledger.ts), outside the repository.
 *
 * `everyModel` is what a run uses: the Claude API for Claude's models and this computer for the second solver.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { BANK_DIR } from './ledger';
import { claudeApi, isLocal, WORKSPACE_VARIABLE, type ModelApi } from './llm';
import { localApi } from './local';

export const WORKSPACE_FILE = path.join(BANK_DIR, 'workspace.json');

/** The workspace requests are made in, when one has been named or found. */
export function workspaceId(file = WORKSPACE_FILE): string | null {
  const named = process.env[WORKSPACE_VARIABLE]?.trim();
  if (named) return named;
  try {
    const id = (JSON.parse(readFileSync(file, 'utf8')) as { id?: unknown }).id;
    return typeof id === 'string' && id ? id : null;
  } catch {
    return null;
  }
}

export function rememberWorkspace(workspace: { id: string; name: string }, file = WORKSPACE_FILE): void {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify({ ...workspace, found: new Date().toISOString().slice(0, 10) })}\n`);
}

/** The Claude API with the key from the environment, in the workspace that was named or found. */
export function connect() {
  return claudeApi(undefined, workspaceId());
}

/**
 * Every model the pipeline uses behind one `ModelApi`: each request goes where its model runs. Neither service is
 * set up before it is needed, so a run of the local model alone needs no key.
 */
export function everyModel(claude: () => ModelApi = connect, local: () => ModelApi = localApi): ModelApi {
  let remote: ModelApi | undefined;
  let here: ModelApi | undefined;
  const cloud = () => (remote ??= claude());
  const of = (model: string) => (isLocal(model) ? (here ??= local()) : cloud());
  return {
    create: async (params) => of(params.model).create(params),
    batchCreate: async (requests) => {
      const mine = requests.find((r) => isLocal(r.params.model));
      return (mine ? of(mine.params.model) : cloud()).batchCreate(requests);
    },
    batchEnded: async (id) => cloud().batchEnded(id),
    batchResults: async (id) => cloud().batchResults(id),
  };
}
