interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const memoryStore = new Map<string, RateLimitRecord>();

export function rateLimit(
  key: string,
  maxRequests = 10,
  windowMs = 60 * 1000
): { success: boolean; remaining: number } {
  const now = Date.now();
  const record = memoryStore.get(key);

  if (!record || record.resetTime < now) {
    // Re-insert so insertion order tracks recency, allowing O(1) loop-free eviction.
    if (record) {
      memoryStore.delete(key);
    } else if (memoryStore.size >= 10000) {
      const oldestKey = memoryStore.keys().next().value;
      if (oldestKey !== undefined) {
        memoryStore.delete(oldestKey);
      }
    }

    memoryStore.set(key, {
      count: 1,
      resetTime: now + windowMs,
    });
    return { success: true, remaining: maxRequests - 1 };
  }

  if (record.count >= maxRequests) {
    return { success: false, remaining: 0 };
  }

  record.count += 1;
  return { success: true, remaining: maxRequests - record.count };
}
