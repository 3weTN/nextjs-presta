type CookieValue = { name: string; value: string };

class CookieStore {
  private store = new Map<string, string>();

  get(name: string): CookieValue | undefined {
    const value = this.store.get(name);
    return value ? { name, value } : undefined;
  }

  set(name: string, value: string): void {
    this.store.set(name, value);
  }

  delete(name: string): void {
    this.store.delete(name);
  }

  has(name: string): boolean {
    return this.store.has(name);
  }
}

const cookieStore = new CookieStore();

export function cookies() {
  return cookieStore;
}

export function headers() {
  return new Map();
}
