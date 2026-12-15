import { readFile, access } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

export async function report(config, { baseDir = process.cwd(), env = process.env, fetcher = fetch } = {}) {
  if (!config || !Array.isArray(config.checks) || config.checks.length === 0) throw Error('checks must be a nonempty array');
  const results = [];
  for (const check of config.checks) {
    if (!check || typeof check.name !== 'string' || !['env','file','http','node'].includes(check.type)) throw Error('Each check needs a name and supported type');
    let passed = false;
    let detail = '';
    try {
      switch(check.type) {
        case 'env':
          if (typeof check.key !== 'string') throw Error('key is required');
          passed = Boolean(env[check.key]?.trim());
          detail = passed ? 'Variable is present' : 'Set ' + check.key + ' in the target environment';
          break;
        case 'file':
          if (typeof check.path !== 'string') throw Error('path is required');
          await access(resolve(baseDir, check.path));
          passed = true; detail = 'File is accessible';
          break;
        case 'node': {
          if (!Number.isInteger(check.minimumMajor) || check.minimumMajor < 1) throw Error('minimumMajor must be positive');
          const major = Number(process.versions.node.split('.')[0]);
          passed = major >= check.minimumMajor;
          detail = 'Node ' + major + '; requires ' + check.minimumMajor + '+';
          break;
        }
        case 'http': {
          const url = new URL(check.url);
          if (!['http:','https:'].includes(url.protocol) || url.username || url.password) throw Error('Use an HTTP URL without embedded credentials');
          const status = check.status ?? 200;
          if (!Number.isInteger(status) || status < 100 || status > 599) throw Error('Invalid expected status');
          const response = await fetcher(url, {redirect:'manual',signal:AbortSignal.timeout(5000)});
          passed = response.status === status;
          detail = 'HTTP ' + response.status + '; expected ' + status;
          await response.body?.cancel();
        }
      }
    } catch {
      detail = 'Check could not complete. ' + (check.fix || 'Verify its configuration and availability.');
    }
    results.push({name:check.name,type:check.type,passed,detail,fix:passed ? null : (check.fix || detail)});
  }
  return { ready: results.every(r=>r.passed), results };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const path = resolve(process.argv[2] || 'checks.example.json');
    const result = await report(JSON.parse(await readFile(path,'utf8')), {baseDir:dirname(path)});
    console.log(JSON.stringify(result,null,2));
    process.exitCode = result.ready ? 0 : 1;
  } catch(error) { console.error(error.message); process.exitCode=2; }
}
