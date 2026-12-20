// Pulls every device repo listed in devices.json into public/devices/<id>/.
//
// The hub never edits a device repo. Each device stays a self-contained static
// site; this script fetches it at the ref pinned in devices.json and copies its
// files verbatim (minus the excluded ones) into public/, where Vite serves and
// builds them untouched. Pin "ref" to a commit SHA for a frozen build, or to a
// branch name to track it.
//
// Runs locally and on Vercel's build image (git is available there).

import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const registryPath = join(root, 'devices.json');
const publicDevices = join(root, 'public', 'devices');
const cache = join(root, '.devices');

const DEFAULT_EXCLUDE = ['.git', '.github', 'node_modules', '.gitignore'];
const GIT = { encoding: 'utf8' };

function git(args, cwd) {
  return execFileSync('git', args, { ...GIT, cwd });
}

function syncOne(device) {
  const { id, repo, ref = 'main', sync = true } = device;
  if (sync === false) {
    console.log(`skipped ${id} (external url)`);
    return;
  }
  if (!id || !repo) throw new Error(`Device entry needs "id" and "repo": ${JSON.stringify(device)}`);
  const target = join(publicDevices, id);
  const cached = join(cache, id);

  // Clone once, then hard-reset to the pinned ref on every run.
  if (!existsSync(cached)) {
    mkdirSync(cache, { recursive: true });
    git(['clone', '--quiet', '--depth', '1', '--branch', ref, repo, cached]);
  } else {
    git(['fetch', '--quiet', '--depth', '1', 'origin', ref], cached);
    git(['reset', '--quiet', '--hard', 'FETCH_HEAD'], cached);
  }

  const exclude = [...DEFAULT_EXCLUDE, ...(device.exclude ?? [])];
  rmSync(target, { recursive: true, force: true });
  mkdirSync(dirname(target), { recursive: true });
  cpSync(cached, target, {
    recursive: true,
    filter: (src) => {
      const name = src.split(/[\\/]/).pop();
      return !exclude.some((pattern) => pattern === name);
    },
  });
  console.log(`synced ${id} @ ${ref} -> public/devices/${id}`);
}

const registry = JSON.parse(readFileSync(registryPath, 'utf8'));
mkdirSync(publicDevices, { recursive: true });
for (const device of registry.devices ?? []) syncOne(device);
console.log(`done: ${registry.devices.length} device(s)`);
