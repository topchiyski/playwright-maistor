import { describe, expect, test } from 'vitest';

import { hostOf, isFirstPartyRequest, isHostInDomains } from '../../src/network/host-rules';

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
