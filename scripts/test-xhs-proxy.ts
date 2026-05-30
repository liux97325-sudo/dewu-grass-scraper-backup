import assert from 'node:assert/strict';
import http from 'node:http';
import { Server as ProxyChainServer } from 'proxy-chain';
import { fetch as undiciFetch, ProxyAgent } from 'undici';
import { parseProxyEndpoints, XiaohongshuProxyPool } from '../api/services/xiaohongshuProxy.js';

async function listen(server: http.Server, port: number): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', resolve);
  });
}

const targetPort = 39_110;
const upstreamPort = 39_111;
const localProxyPort = 39_112;
let providerCalls = 0;
let upstreamConnections = 0;

assert.deepEqual(
  parseProxyEndpoints('10.0.0.2:8080\n10.0.0.3:8081'),
  ['http://10.0.0.2:8080', 'http://10.0.0.3:8081'],
);
assert.deepEqual(
  parseProxyEndpoints('{"data":[{"IP":"127.0.0.1","Port":39111}]}'),
  ['http://127.0.0.1:39111'],
);

const rotationPool = new XiaohongshuProxyPool(
  'http://proxy-provider.test/get-ip',
  undefined,
  30_000,
  1_000,
  'http',
  async () => new Response('10.0.0.2:8080\n10.0.0.3:8081'),
);
assert.equal(await rotationPool.getUpstreamProxyUrl(), 'http://10.0.0.2:8080');
assert.equal(await rotationPool.getUpstreamProxyUrl(), 'http://10.0.0.2:8080');
rotationPool.rotateUpstream();
assert.equal(await rotationPool.getUpstreamProxyUrl(), 'http://10.0.0.3:8081');

const target = http.createServer((_request, response) => {
  response.end('proxied');
});
const upstream = new ProxyChainServer({ host: '127.0.0.1', port: upstreamPort });
upstream.on('connectionClosed', () => {
  upstreamConnections += 1;
});

const pool = new XiaohongshuProxyPool(
  'http://proxy-provider.test/get-ip',
  undefined,
  80,
  10,
  'http',
  async () => {
    providerCalls += 1;
    return new Response(`127.0.0.1:${upstreamPort}`);
  },
);
const localProxy = new ProxyChainServer({
  host: '127.0.0.1',
  port: localProxyPort,
  prepareRequestFunction: async () => ({
    upstreamProxyUrl: await pool.getUpstreamProxyUrl(),
  }),
});

try {
  await listen(target, targetPort);
  await upstream.listen();
  await localProxy.listen();
  let dispatcher = new ProxyAgent(`http://127.0.0.1:${localProxyPort}`);

  const first = await undiciFetch(`http://127.0.0.1:${targetPort}`, { dispatcher });
  assert.equal(await first.text(), 'proxied');
  assert.equal(providerCalls, 1);

  await dispatcher.close();
  await new Promise(resolve => setTimeout(resolve, 90));
  dispatcher = new ProxyAgent(`http://127.0.0.1:${localProxyPort}`);
  const second = await undiciFetch(`http://127.0.0.1:${targetPort}`, { dispatcher });
  assert.equal(await second.text(), 'proxied');
  assert.equal(providerCalls, 2);

  await dispatcher.close();
} finally {
  await localProxy.close(true);
  await upstream.close(true);
  await new Promise<void>(resolve => target.close(() => resolve()));
}

assert.ok(upstreamConnections >= 1);
console.log('小红书代理池本地测试通过');
