import type { BrowserContext } from '@playwright/test';

import { hostOf, isFirstPartyRequest, isHostInDomains, isSiteServiceRequest } from './host-rules';

/** What a blocking rule stopped during one test: the count and the hosts, for the report. */
export class BlockedRequestLog {
  readonly #hosts = new Map<string, number>();

  public record(address: string): void {
    const host = hostOf(address) || 'unknown';
    this.#hosts.set(host, (this.#hosts.get(host) ?? 0) + 1);
  }

  public get count(): number {
    let total = 0;
    for (const hostCount of this.#hosts.values()) {
      total += hostCount;
    }
    return total;
  }

  public get hosts(): readonly string[] {
    return [...this.#hosts.keys()].sort();
  }
}

/**
 * Lets first-party requests and the named site services through, and aborts the rest: ads, trackers
 * and analytics. Tests then measure the site, not someone else's servers, and send nothing to third
 * parties. `serviceHosts` is matched by exact host name (see `siteServiceHosts`).
 */
export async function blockThirdPartyRequests(
  context: BrowserContext,
  firstPartyDomains: readonly string[],
  serviceHosts: readonly string[],
): Promise<BlockedRequestLog> {
  const log = new BlockedRequestLog();
  await context.route('**/*', async (route) => {
    const address = route.request().url();
    if (isFirstPartyRequest(address, firstPartyDomains) || isSiteServiceRequest(address, serviceHosts)) {
      await route.fallback();
      return;
    }
    log.record(address);
    await route.abort('blockedbyclient');
  });
  return log;
}

/**
 * Aborts and counts every request to the guarded domains. The framework's self-tests use it to prove
 * they never touch the public sample site: the count must be zero.
 */
export async function guardAgainstDomains(
  context: BrowserContext,
  guardedDomains: readonly string[],
): Promise<BlockedRequestLog> {
  const log = new BlockedRequestLog();
  await context.route('**/*', async (route) => {
    const address = route.request().url();
    if (!isHostInDomains(hostOf(address), guardedDomains)) {
      await route.fallback();
      return;
    }
    log.record(address);
    await route.abort('blockedbyclient');
  });
  return log;
}
