import { describe, expect, it } from 'vitest';
import { assertSameOrigin } from '@/lib/auth/csrf';

const APP_URL = 'http://localhost:3000';

function makeRequest(method: string, headers: Record<string, string> = {}): Request {
  return new Request(`${APP_URL}/api/proxy/users`, { method, headers });
}

function expectForbidden(request: Request) {
  try {
    assertSameOrigin(request);
    expect.unreachable('expected assertSameOrigin to throw');
  } catch (error) {
    expect(error).toBeInstanceOf(Response);
    expect((error as Response).status).toBe(403);
  }
}

describe('assertSameOrigin', () => {
  it('allows safe methods without any headers', () => {
    expect(() => assertSameOrigin(makeRequest('GET'))).not.toThrow();
    expect(() => assertSameOrigin(makeRequest('HEAD'))).not.toThrow();
  });

  it('allows mutating requests from the same origin', () => {
    expect(() => assertSameOrigin(makeRequest('POST', { origin: APP_URL }))).not.toThrow();
    expect(() =>
      assertSameOrigin(makeRequest('DELETE', { 'sec-fetch-site': 'same-origin' })),
    ).not.toThrow();
    expect(() =>
      assertSameOrigin(makeRequest('POST', { origin: APP_URL, 'sec-fetch-site': 'same-origin' })),
    ).not.toThrow();
  });

  it('rejects mutating requests with no provenance headers', () => {
    expectForbidden(makeRequest('POST'));
    expectForbidden(makeRequest('PATCH'));
  });

  it('rejects cross-origin requests', () => {
    expectForbidden(makeRequest('POST', { origin: 'https://evil.com' }));
    expectForbidden(makeRequest('POST', { origin: APP_URL, 'sec-fetch-site': 'cross-site' }));
    expectForbidden(makeRequest('DELETE', { 'sec-fetch-site': 'cross-site' }));
  });
});
