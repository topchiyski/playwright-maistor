import { describe, expect, test } from 'vitest';

import {
  hostOf,
  isFirstPartyRequest,
  isHostInDomains,
  isSiteServiceRequest,
  siteServiceHosts,
} from '../../src/network/host-rules';

describe('isHostInDomains', () => {
  test('matches the domain itself and its subdomains, ignoring case', () => {
    expect(isHostInDomains('practicesoftwaretesting.com', ['practicesoftwaretesting.com'])).toBe(true);
    expect(isHostInDomains('API.PracticeSoftwareTesting.com', ['practicesoftwaretesting.com'])).toBe(true);
  });

  test('does not match a host that only ends with the same letters', () => {
    expect(isHostInDomains('notpracticesoftwaretesting.com', ['practicesoftwaretesting.com'])).toBe(false);
    expect(isHostInDomains('practicesoftwaretesting.com.example.net', ['practicesoftwaretesting.com'])).toBe(false);
  });
});

describe('hostOf', () => {
  test('reads the host name of a web address', () => {
    expect(hostOf('https://www.googletagmanager.com/gtag/js?id=1')).toBe('www.googletagmanager.com');
  });

  test('returns an empty string for an address without a host', () => {
    expect(hostOf('data:image/png;base64,AAAA')).toBe('');
    expect(hostOf('not an address')).toBe('');
  });
});

describe('isFirstPartyRequest', () => {
  const firstPartyDomains = ['practicesoftwaretesting.com', 'api.practicesoftwaretesting.com'];

  test('lets the site and its API through', () => {
    expect(isFirstPartyRequest('https://practicesoftwaretesting.com/', firstPartyDomains)).toBe(true);
    expect(isFirstPartyRequest('https://api.practicesoftwaretesting.com/products', firstPartyDomains)).toBe(true);
  });

  test('stops trackers and analytics', () => {
    expect(isFirstPartyRequest('https://www.googletagmanager.com/gtag/js', firstPartyDomains)).toBe(false);
    expect(isFirstPartyRequest('https://region1.google-analytics.com/g/collect', firstPartyDomains)).toBe(false);
  });

  test('lets addresses without a host through, because the page made them itself', () => {
    expect(isFirstPartyRequest('data:image/svg+xml,<svg/>', firstPartyDomains)).toBe(true);
  });
});

describe('isSiteServiceRequest', () => {
  test('the named list holds only the hosts of the site security check', () => {
    expect(siteServiceHosts).toEqual(['challenges.cloudflare.com', 'brunhild.challenges.cloudflare.com']);
  });

  test('lets the site security check through by its exact host names', () => {
    expect(isSiteServiceRequest('https://challenges.cloudflare.com/cdn-cgi/challenge-platform/h/g/orchestrate', siteServiceHosts)).toBe(true);
    expect(isSiteServiceRequest('https://CHALLENGES.cloudflare.com/turnstile', siteServiceHosts)).toBe(true);
    expect(isSiteServiceRequest('https://brunhild.challenges.cloudflare.com/cdn-cgi/challenge-platform/h/b/flow', siteServiceHosts)).toBe(true);
  });

  test('does not let other hosts of the same company, subdomains or look-alikes through', () => {
    expect(isSiteServiceRequest('https://static.cloudflareinsights.com/beacon.min.js', siteServiceHosts)).toBe(false);
    expect(isSiteServiceRequest('https://cloudflare.com/', siteServiceHosts)).toBe(false);
    expect(isSiteServiceRequest('https://extra.challenges.cloudflare.com/', siteServiceHosts)).toBe(false);
    expect(isSiteServiceRequest('https://challenges.cloudflare.com.example.net/', siteServiceHosts)).toBe(false);
  });

  test('never matches an address without a host, or an empty list', () => {
    expect(isSiteServiceRequest('data:image/png;base64,AAAA', siteServiceHosts)).toBe(false);
    expect(isSiteServiceRequest('https://challenges.cloudflare.com/', [])).toBe(false);
  });
});
