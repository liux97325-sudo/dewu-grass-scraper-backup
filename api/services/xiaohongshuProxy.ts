import { Server as ProxyChainServer } from 'proxy-chain';
import { ProxyAgent } from 'undici';
import { platformConfig } from '../config/platforms.js';

interface ProxyLease {
  url: string;
  expiresAt: number;
}

export interface XiaohongshuProxyStatus {
  enabled: boolean;
  mode: 'provider' | 'static' | 'direct';
  localProxyActive: boolean;
  availableUpstreams: number;
  leaseExpiresAt?: string;
}

type FetchLike = typeof fetch;

export function parseProxyEndpoints(payload: string, scheme = 'http'): string[] {
  const endpoints = new Set<string>();
  const addEndpoint = (host: string, port: string) => {
    const octets = host.split('.').map(Number);
    const numericPort = Number(port);
    if (
      octets.length === 4 &&
      octets.every(octet => Number.isInteger(octet) && octet >= 0 && octet <= 255) &&
      Number.isInteger(numericPort) &&
      numericPort >= 1 &&
      numericPort <= 65_535
    ) {
      endpoints.add(`${scheme}://${host}:${numericPort}`);
    }
  };

  for (const match of payload.matchAll(/(?<!\d)(\d{1,3}(?:\.\d{1,3}){3}):(\d{1,5})(?!\d)/g)) {
    addEndpoint(match[1], match[2]);
  }

  try {
    const visit = (value: unknown) => {
      if (Array.isArray(value)) {
        value.forEach(visit);
        return;
      }
      if (!value || typeof value !== 'object') return;
      const record = value as Record<string, unknown>;
      const host = record.ip ?? record.IP ?? record.host ?? record.Host;
      const port = record.port ?? record.Port ?? record.PORT;
      if (typeof host === 'string' && (typeof port === 'string' || typeof port === 'number')) {
        addEndpoint(host, String(port));
      }
      Object.values(record).forEach(visit);
    };
    visit(JSON.parse(payload));
  } catch {
    // Plain-text provider responses are handled by the regular expression above.
  }

  return [...endpoints];
}

export class XiaohongshuProxyPool {
  private leases: ProxyLease[] = [];
  private nextLeaseIndex = 0;
  private refreshPromise?: Promise<void>;

  constructor(
    private readonly providerUrl = platformConfig.xiaohongshu.proxyProviderUrl,
    private readonly staticProxyServer = platformConfig.xiaohongshu.proxyServer,
    private readonly ttlMs = platformConfig.xiaohongshu.proxyTtlMs,
    private readonly refreshMarginMs = platformConfig.xiaohongshu.proxyRefreshMarginMs,
    private readonly upstreamScheme = platformConfig.xiaohongshu.proxyUpstreamScheme,
    private readonly fetchImpl: FetchLike = fetch,
  ) {}

  get mode(): XiaohongshuProxyStatus['mode'] {
    if (this.providerUrl) return 'provider';
    return this.staticProxyServer ? 'static' : 'direct';
  }

  async getUpstreamProxyUrl(): Promise<string | undefined> {
    if (!this.providerUrl) return this.staticProxyServer;
    await this.ensureFreshLeases();
    const active = this.getActiveLeases();
    if (active.length === 0) throw new Error('小红书代理 API 未返回可用 IP');
    const lease = active[this.nextLeaseIndex % active.length];
    return lease.url;
  }

  rotateUpstream(): void {
    this.nextLeaseIndex += 1;
  }

  snapshot(): Pick<XiaohongshuProxyStatus, 'availableUpstreams' | 'leaseExpiresAt'> {
    const active = this.getActiveLeases();
    const leaseExpiresAt = active.length > 0
      ? new Date(Math.min(...active.map(lease => lease.expiresAt))).toISOString()
      : undefined;
    return { availableUpstreams: active.length, leaseExpiresAt };
  }

  private getActiveLeases(): ProxyLease[] {
    const minimumExpiry = Date.now() + this.refreshMarginMs;
    return this.leases.filter(lease => lease.expiresAt > minimumExpiry);
  }

  private async ensureFreshLeases(): Promise<void> {
    if (this.getActiveLeases().length > 0) return;
    if (!this.refreshPromise) {
      this.refreshPromise = this.refreshLeases().finally(() => {
        this.refreshPromise = undefined;
      });
    }
    await this.refreshPromise;
  }

  private async refreshLeases(): Promise<void> {
    if (!this.providerUrl) return;
    const response = await this.fetchImpl(this.providerUrl, {
      signal: AbortSignal.timeout(platformConfig.xiaohongshu.proxyProviderTimeoutMs),
    });
    if (!response.ok) throw new Error(`小红书代理 API 请求失败：HTTP ${response.status}`);
    const endpoints = parseProxyEndpoints(await response.text(), this.upstreamScheme);
    if (endpoints.length === 0) throw new Error('小红书代理 API 未返回可识别的 IP:端口');
    const expiresAt = Date.now() + this.ttlMs;
    this.leases = endpoints.map(url => ({ url, expiresAt }));
    this.nextLeaseIndex = 0;
  }
}

class XiaohongshuProxyManager {
  private readonly pool = new XiaohongshuProxyPool();
  private localServer?: ProxyChainServer;
  private dispatcher?: ProxyAgent;
  private startPromise?: Promise<void>;

  async getBrowserProxyUrl(): Promise<string | undefined> {
    if (this.pool.mode === 'direct') return undefined;
    await this.ensureLocalProxy();
    return `http://127.0.0.1:${platformConfig.xiaohongshu.localProxyPort}`;
  }

  async getDispatcher(): Promise<ProxyAgent | undefined> {
    const localProxyUrl = await this.getBrowserProxyUrl();
    if (!localProxyUrl) return undefined;
    this.dispatcher ||= new ProxyAgent({
      uri: localProxyUrl,
      requestTls: platformConfig.xiaohongshu.proxyAllowInsecureCertificates
        ? { rejectUnauthorized: false }
        : undefined,
    });
    return this.dispatcher;
  }

  snapshot(): XiaohongshuProxyStatus {
    return {
      enabled: this.pool.mode !== 'direct',
      mode: this.pool.mode,
      localProxyActive: Boolean(this.localServer),
      ...this.pool.snapshot(),
    };
  }

  rotateUpstream(): void {
    this.pool.rotateUpstream();
    this.localServer?.closeConnections();
  }

  private async ensureLocalProxy(): Promise<void> {
    if (this.localServer) return;
    if (!this.startPromise) {
      this.startPromise = this.startLocalProxy().finally(() => {
        this.startPromise = undefined;
      });
    }
    await this.startPromise;
  }

  private async startLocalProxy(): Promise<void> {
    const server = new ProxyChainServer({
      host: '127.0.0.1',
      port: platformConfig.xiaohongshu.localProxyPort,
      prepareRequestFunction: async () => ({
        upstreamProxyUrl: await this.pool.getUpstreamProxyUrl(),
      }),
    });
    await server.listen();
    this.localServer = server;
  }
}

export const xiaohongshuProxy = new XiaohongshuProxyManager();
