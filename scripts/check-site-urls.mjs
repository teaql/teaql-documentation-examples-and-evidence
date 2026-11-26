/** Check emitted URL policy, without changing example sources or dated receipts. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const build = path.join(root, 'build');
const site = 'https://teaql.io';
const online = process.argv.includes('--online');
const reportArg = process.argv.find(arg => arg.startsWith('--report='));
const failures = [];
const decode = text => text.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
const attrs = tag => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
  .map(([,name,double,single]) => [name.toLowerCase(), decode(double ?? single)]));
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map(([tag]) => attrs(tag));
const canonical = html => tags(html, 'link').filter(a => a.rel === 'canonical').map(a => a.href);
const fetchOptions = {redirect: 'manual', signal: undefined,
  headers: {'User-Agent': 'TeaQL-URL-Verification/1.0', 'Cache-Control': 'no-cache'}};
async function get(url, method = 'GET') {
  const response = await fetch(url, {...fetchOptions, method, signal: AbortSignal.timeout(30000)});
  const body = method === 'HEAD' ? '' : await response.text();
  return {response, body};
}
async function pool(items, fn) {
  let next = 0;
  await Promise.all(Array.from({length: Math.min(6, items.length)}, async () => {
    while (next < items.length) {
      const item = items[next++];
      try { await fn(item); } catch (error) { failures.push(`${item}: ${error.message}`); }
    }
  }));
}
const expectedXml = await fs.readFile(path.join(build, 'sitemap.xml'), 'utf8');
let xml = expectedXml;
if (online) {
  const {response, body} = await get(`${site}/sitemap.xml`);
  if (response.status !== 200) failures.push(`Sitemap HTTP ${response.status}`);
  if (body !== expectedXml) failures.push('Published sitemap differs from this build');
  xml = body;
}
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([,value]) => decode(value));
if (!urls.length || new Set(urls).size !== urls.length) failures.push('Sitemap is empty or contains duplicate URLs');
const routes = new Set(urls.map(url => new URL(url).pathname));
for (const url of urls) {
  const u = new URL(url);
  if (u.origin !== site || !u.pathname.endsWith('/') || u.search || u.hash) failures.push(`Noncanonical sitemap URL: ${url}`);
}
let internalPageLinks = 0;
let internalFileLinks = 0;
let redirects = 0;
const pages = [];
await pool(urls, async url => {
  const u = new URL(url);
  const file = path.join(build, decodeURIComponent(u.pathname), 'index.html');
  const expected = await fs.readFile(file, 'utf8');
  let html = expected;
  if (online) {
    const {response, body} = await get(url);
    if (response.status !== 200) throw new Error(`Canonical URL returns HTTP ${response.status}`);
    if (response.headers.get('x-robots-tag')?.includes('noindex')) throw new Error('Unexpected noindex response');
    if (body !== expected) throw new Error('Published HTML differs from this build');
    html = body;
  }
  const canonicals = canonical(html);
  if (canonicals.length !== 1 || canonicals[0] !== url) failures.push(`${url}: expected one exact self canonical; got ${canonicals}`);
  const og = tags(html, 'meta').find(a => a.property === 'og:url')?.content;
  if (og !== url) failures.push(`${url}: og:url differs: ${og}`);
  for (const a of tags(html, 'a')) {
    if (!a.href) continue;
    let target;
    try { target = new URL(a.href, url); } catch { continue; }
    const externalPath = `${target.hostname}${decodeURIComponent(target.pathname)}`;
    if (/^(?:(?:www\.)?github\.com|raw\.githubusercontent\.com|codeload\.github\.com)\/teaql\/teaql-conformance(?:\/|$)/i.test(externalPath)
        || /^api\.github\.com\/repos\/teaql\/teaql-conformance(?:\/|$)/i.test(externalPath)) {
      failures.push(`${url}: public page links to private conformance repository: ${a.href}`);
    }
    if (target.protocol === 'file:') failures.push(`${url}: public page links to a local file: ${a.href}`);
    if (target.origin !== site) continue;
    if (/^\/(?:assets|examples|img)\//.test(target.pathname)) {
      const filePath = decodeURIComponent(target.pathname);
      if (/\.[^/]+\/?$/.test(filePath)) {
        internalFileLinks++;
        if (filePath.endsWith('/')) failures.push(`${url}: static file link has a trailing slash: ${a.href}`);
        else if (!(await fs.stat(path.join(build, filePath)).catch(() => null))?.isFile())
          failures.push(`${url}: missing static file link: ${a.href}`);
      }
    }
    const normalized = target.pathname === '/' ? '/' : `${target.pathname.replace(/\/$/, '')}/`;
    if (!routes.has(normalized)) continue; // Static files, API endpoints and retired aliases are not article routes.
    internalPageLinks++;
    if (target.pathname !== normalized) failures.push(`${url}: internal page link omits slash: ${a.href}`);
  }
  if (online && u.pathname !== '/') {
    const bare = new URL(url); bare.pathname = bare.pathname.slice(0, -1);
    const {response} = await get(bare.href, 'HEAD');
    const location = response.headers.get('location');
    if (![301,308].includes(response.status) || !location || new URL(location, bare).href !== url)
      failures.push(`${bare.href}: expected permanent redirect to ${url}, got ${response.status} ${location}`);
    else redirects++;
  }
  pages.push({url, canonical: canonicals[0], releasePendingMentions: (html.match(/RELEASE PENDING/g) ?? []).length});
});
const legacy = await fs.readFile(path.join(build, 'docs/category/welcome-to-teaql/index.html'), 'utf8');
if (canonical(legacy)[0] !== `${site}/docs/core/intro/` || !legacy.includes('url=/docs/core/intro/')) failures.push('Legacy redirect target is not normalized');
const report = {observedAt:new Date().toISOString(), mode:online?'online':'build',
  policy:'HTTPS teaql.io directory routes use a trailing slash; bare paths permanently redirect.',
  sitemapUrls:urls.length, checkedPages:pages.length, internalPageLinks, internalFileLinks, permanentRedirects:redirects,
  status:failures.length?'FAIL':'PASS', failures, pages:pages.sort((a,b)=>a.url.localeCompare(b.url))};
if (reportArg) {
  const file = path.resolve(reportArg.slice('--report='.length));
  await fs.mkdir(path.dirname(file), {recursive:true});
  await fs.writeFile(file, JSON.stringify(report,null,2)+'\n');
}
console.log(JSON.stringify({...report,pages:undefined,failures:failures.slice(0,25)},null,2));
if (failures.length) process.exitCode = 1;
