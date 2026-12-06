/** Pure host rules, kept apart from Playwright so unit tests can check them without a browser. */

/** True when `hostName` is one of `domains` or a subdomain of one (api.example.com matches example.com). */
export function isHostInDomains(hostName: string, domains: readonly string[]): boolean {
  const host = hostName.toLowerCase();
  return domains.some((domain) => {
    const lowerDomain = domain.toLowerCase();
    return host === lowerDomain || host.endsWith(`.${lowerDomain}`);
  });
}

/** Reads the host of a request address. Addresses without a host (data:, blob:) return an empty string. */
export function hostOf(address: string): string {
  try {
    return new URL(address).hostname;
  } catch {
    return '';
  }
}

/**
 * Decides whether a request may leave the browser: only the site's own domains and addresses
 * without a host (data: and blob: urls made by the page itself).
 */
export function isFirstPartyRequest(address: string, firstPartyDomains: readonly string[]): boolean {
  const host = hostOf(address);
  return host === '' || isHostInDomains(host, firstPartyDomains);
}

/**
 * Hosts that are not the site but work for it, allowed one by one and by exact name. Each entry is a
 * decision (docs/decisions/0004), never an ad, a tracker or analytics.
 * - challenges.cloudflare.com: the site's own security check. It must be able to run as the site intends;
 *   blocking it shows a check page instead of the shop.
 * - brunhild.challenges.cloudflare.com: a host the same check asked for on a GitHub runner
 *   (docs/decisions/0002). Named exactly, like the first; other subdomains stay blocked.
 */
export const siteServiceHosts: readonly string[] = ['challenges.cloudflare.com', 'brunhild.challenges.cloudflare.com'];

/** True when the request's host is exactly one of `serviceHosts`: no subdomains and no look-alikes. */
export function isSiteServiceRequest(address: string, serviceHosts: readonly string[]): boolean {
  const host = hostOf(address).toLowerCase();
  return host !== '' && serviceHosts.some((serviceHost) => serviceHost.toLowerCase() === host);
}
