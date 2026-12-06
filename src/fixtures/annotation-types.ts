/** Annotation names that fixtures write and the request guard reporter reads. */
export const annotationTypes = {
  publicSiteRequests: 'public-site-requests',
  blockedThirdPartyRequests: 'blocked-third-party-requests',
  cleanupWarning: 'cleanup-warning',
} as const;

/** The public sample site's domain. The self-tests must never send a request to it. */
export const publicSampleDomain = 'practicesoftwaretesting.com';
