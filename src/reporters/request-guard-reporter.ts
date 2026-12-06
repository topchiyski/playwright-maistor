import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import type { Reporter, TestCase } from '@playwright/test/reporter';

import { annotationTypes } from '../fixtures/annotation-types';

/** The leading number of an annotation such as "3 www.googletagmanager.com". */
function leadingCount(description: string | undefined): number {
  const match = /^\d+/.exec(description ?? '');
  return match === null ? 0 : Number(match[0]);
}

/**
 * Adds up what the request guards counted in the whole run and prints one line per guard:
 * requests to the public site from the self-tests (must be zero), and third-party requests blocked.
 * It also writes the totals to test-results/request-guard-summary.json.
 */
export default class RequestGuardReporter implements Reporter {
  #publicSiteRequests = 0;
  #blockedThirdPartyRequests = 0;
  #selfTestsSeen = 0;

  public onTestEnd(test: TestCase): void {
    for (const annotation of test.annotations) {
      if (annotation.type === annotationTypes.publicSiteRequests) {
        this.#selfTestsSeen += 1;
        this.#publicSiteRequests += leadingCount(annotation.description);
      }
      if (annotation.type === annotationTypes.blockedThirdPartyRequests) {
        this.#blockedThirdPartyRequests += leadingCount(annotation.description);
      }
    }
  }

  public onEnd(): void {
    const summary = {
      selfTestsGuarded: this.#selfTestsSeen,
      publicSiteRequestsFromSelfTests: this.#publicSiteRequests,
      blockedThirdPartyRequests: this.#blockedThirdPartyRequests,
    };
    const outputFolder = path.resolve('test-results');
    mkdirSync(outputFolder, { recursive: true });
    writeFileSync(path.join(outputFolder, 'request-guard-summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
    console.log(
      `Request guard: ${String(summary.publicSiteRequestsFromSelfTests)} public site requests from ` +
        `${String(summary.selfTestsGuarded)} self-tests; ${String(summary.blockedThirdPartyRequests)} third-party requests blocked.`,
    );
  }

  public printsToStdio(): boolean {
    return false;
  }
}
