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
