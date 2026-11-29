import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );
const problems = [];

if (process.argv.includes('--dist')) {
  for (const file of walk('dist').filter((f) => f.endsWith('.html'))) {
    const html = readFileSync(file, 'utf8');
    for (const [tag] of html.matchAll(/<script\b[^>]*>/g)) {
      if (!/\ssrc=/.test(tag)) problems.push(`${file}: inline script (blocked by the CSP)`);
    }
    if (/\son[a-z]+=["']/.test(html)) problems.push(`${file}: inline event handler`);
    if (!/http-equiv="Content-Security-Policy"/.test(html)) problems.push(`${file}: the CSP meta tag is missing`);
  }
} else {
  const sinks = /set:html|innerHTML|outerHTML|insertAdjacentHTML|createContextualFragment|document\.write|\beval\(|new Function\(|is:inline/;
  for (const file of walk('src').filter((f) => /\.(astro|ts|mjs|js)$/.test(f))) {
    readFileSync(file, 'utf8')
      .split('\n')
      .forEach((line, i) => {
        if (sinks.test(line)) problems.push(`${file}:${i + 1}: forbidden HTML or code sink`);
      });
  }
  const config = readFileSync('astro.config.mjs', 'utf8');
  const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
  if (!/output:\s*'static'/.test(config)) problems.push("astro.config.mjs: output must be 'static'");
  if (/adapter\s*:/.test(config)) problems.push('astro.config.mjs: no adapter allowed');
  if (/host:\s*(true|'|")/.test(config)) problems.push('astro.config.mjs: the dev server must stay on localhost');
  if (Object.values(pkg.scripts).some((s) => s.includes('--host'))) problems.push('package.json: no --host');
  for (const path of ['src/middleware.ts', 'src/middleware', 'src/actions']) {
    if (existsSync(path)) problems.push(`${path}: middleware and Actions are not allowed`);
  }
  if (!existsSync('package-lock.json')) problems.push('package-lock.json is missing');
  const hosted = readFileSync('public/_headers', 'utf8').split('\n').filter((l) => l.startsWith('  ')).map((l) => l.trim());
  const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')).headers[0].headers.map((h) => `${h.key}: ${h.value}`);
  if (hosted.join() !== vercel.join()) problems.push('vercel.json and public/_headers differ');
  const nginx = [...readFileSync('docker/security-headers.conf', 'utf8').replace('$csp_upgrade', '; upgrade-insecure-requests').matchAll(/^add_header (\S+) "(.*)" always;$/gm)].map((m) => `${m[1]}: ${m[2]}`);
  if (hosted.join() !== nginx.join()) problems.push('docker/security-headers.conf and public/_headers differ');
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('security check passed');
