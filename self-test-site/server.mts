/**
 * A tiny local web shop for the framework's self-tests. It copies the markup the page objects expect
 * (the same data-test names as the sample site), so the page objects and fixtures can be tested
 * offline, fast and without touching the public site. No dependencies: Node's own http module.
 * Run: node self-test-site/server.mts  (Node.js 26 runs TypeScript files directly)
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer, type ServerResponse } from 'node:http';
import path from 'node:path';

interface CatalogProduct {
  readonly id: string;
  readonly name: string;
  readonly price: number;
}

const catalog: readonly CatalogProduct[] = [
  { id: 'local-01', name: 'Combination Pliers', price: 14.15 },
  { id: 'local-02', name: 'Claw Hammer', price: 13.41 },
  { id: 'local-03', name: 'Bolt Cutters', price: 48.41 },
  { id: 'local-04', name: 'Long Nose Pliers', price: 14.24 },
];

const portNumber = 4173;
const pagesFolder = path.join(import.meta.dirname, 'pages');

const pageRoutes: readonly (readonly [RegExp, string])[] = [
  [/^\/$/, 'home.html'],
  [/^\/product\/[\w-]+$/, 'product.html'],
  [/^\/auth\/login$/, 'login.html'],
  [/^\/account$/, 'account.html'],
  [/^\/checkout$/, 'checkout.html'],
  [/^\/tracker-page$/, 'tracker-page.html'],
];

// The built migration guide (npm run guide:build), served at the address it has on GitHub Pages, so its
// own checks (tests/guide-site) can open every page offline.
const guideAddressPrefix = '/playwright-maistor/guide/';
const guideFolder = path.resolve(import.meta.dirname, '..', 'site', 'guide');
const guideContentTypes: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

/** The file for a guide address, or undefined. Never a file outside the guide's folder. */
function guideFileFor(route: string): string | undefined {
  const relativePath = decodeURIComponent(route.slice(guideAddressPrefix.length));
  const filePath = path.resolve(guideFolder, relativePath === '' ? 'index.html' : relativePath);
  if (filePath !== guideFolder && !filePath.startsWith(guideFolder + path.sep)) {
    return undefined;
  }
  return existsSync(filePath) && statSync(filePath).isFile() ? filePath : undefined;
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
}

function sendFile(response: ServerResponse, fileName: string, contentType: string): void {
  response.writeHead(200, { 'content-type': contentType });
  response.end(readFileSync(path.join(pagesFolder, fileName)));
}

const server = createServer((request, response) => {
  const address = new URL(request.url ?? '/', `http://127.0.0.1:${String(portNumber)}`);
  const route = address.pathname;

  if (route === '/health') {
    response.writeHead(200, { 'content-type': 'text/plain' });
    response.end('ok');
    return;
  }
  if (route === '/api/products') {
    sendJson(response, 200, { data: catalog });
    return;
  }
  if (route === '/api/products/search') {
    const searchText = (address.searchParams.get('q') ?? '').toLowerCase();
    sendJson(response, 200, { data: catalog.filter((product) => product.name.toLowerCase().includes(searchText)) });
    return;
  }
  const productMatch = /^\/api\/products\/([\w-]+)$/.exec(route);
  if (productMatch !== null) {
    const product = catalog.find((item) => item.id === productMatch[1]);
    if (product === undefined) {
      sendJson(response, 404, { message: 'Requested item not found' });
      return;
    }
    sendJson(response, 200, product);
    return;
  }
  if (route.startsWith(guideAddressPrefix)) {
    const guideFile = guideFileFor(route);
    if (guideFile === undefined) {
      response.writeHead(404, { 'content-type': 'text/plain' });
      response.end('Not found in the built guide. Run npm run guide:build first.');
      return;
    }
    response.writeHead(200, { 'content-type': guideContentTypes[path.extname(guideFile)] ?? 'application/octet-stream' });
    response.end(readFileSync(guideFile));
    return;
  }
  if (route === '/assets/shop.js') {
    sendFile(response, 'shop.js', 'text/javascript');
    return;
  }
  const page = pageRoutes.find(([pattern]) => pattern.test(route));
  if (page !== undefined) {
    sendFile(response, page[1], 'text/html; charset=utf-8');
    return;
  }
  response.writeHead(404, { 'content-type': 'text/plain' });
  response.end('Not found');
});

server.listen(portNumber, '127.0.0.1', () => {
  console.log(`Self-test site on http://127.0.0.1:${String(portNumber)}`);
});
