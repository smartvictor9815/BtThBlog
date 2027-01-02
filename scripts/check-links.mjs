// Check public vendor pages only. Skip private mirrors, social links and direct installers.
import { readdirSync, readFileSync } from 'node:fs';
import { parse } from 'parse5';

const domains = ['broadcom.com', 'vmware.com', 'microsoft.com', 'parallels.com', 'getutm.app', 'github.com'];
const links = new Set();
function collect(node) {
  const href = node.attrs?.find(attr => attr.name === 'href')?.value;
  if (node.tagName === 'a' && href?.startsWith('https://')) {
    const url = new URL(href);
    if (!url.port && domains.some(domain => url.hostname === domain || url.hostname.endsWith('.' + domain))
        && !/\.(iso|dmg|exe|zip)$/i.test(url.pathname)) links.add(url.href);
  }
  node.childNodes?.forEach(collect);
}
for (const name of readdirSync('dist/posts')) {
  collect(parse(readFileSync('dist/posts/' + name + '/index.html', 'utf8')));
}
for (const href of links) {
  try {
    const response = await fetch(href, { method: 'HEAD', signal: AbortSignal.timeout(12000) });
    if ([404, 410].includes(response.status)) process.exitCode = 1;
    console.log(response.ok ? '可访问' : '请复核', response.status, href);
  } catch (error) {
    console.warn('需要人工复核', href, error.message);
  }
}
