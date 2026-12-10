import { RateLimiter } from '../rate-limit';

describe('RateLimiter', () => {
  it('allows `max` hits per window and key, then reports when to retry', () => {
    const limiter = new RateLimiter(2, 60_000);
    expect(limiter.hit('a', 0).allowed).toBe(true);
    expect(limiter.hit('a', 1_000).allowed).toBe(true);
    expect(limiter.hit('a', 2_000)).toEqual({ allowed: false, retryAfterSeconds: 58 });
    // Other keys have their own budget
    expect(limiter.hit('b', 2_000).allowed).toBe(true);
  });

  it('starts a new window once the previous one ends', () => {
    const limiter = new RateLimiter(1, 60_000);
    limiter.hit('a', 0);
    expect(limiter.hit('a', 30_000).allowed).toBe(false);
    expect(limiter.hit('a', 60_000).allowed).toBe(true);
  });
});
