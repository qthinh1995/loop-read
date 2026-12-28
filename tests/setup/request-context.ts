type StoredCookie = { name: string; value: string };

export const requestContext = {
  cookies: new Map<string, StoredCookie>(),
  headers: new Headers(),
  reset(ip = "203.0.113.1") {
    this.cookies.clear();
    this.headers = new Headers({ "x-forwarded-for": ip });
  },
};

export class RedirectSignal extends Error {
  constructor(readonly location: string) {
    super(`Redirected to ${location}`);
  }
}

export const cookieStore = {
  getAll: () => [...requestContext.cookies.values()],
  get: (name: string) => requestContext.cookies.get(name),
  has: (name: string) => requestContext.cookies.has(name),
  set: (nameOrCookie: string | StoredCookie, value?: string) => {
    const cookie =
      typeof nameOrCookie === "string" ? { name: nameOrCookie, value: value ?? "" } : nameOrCookie;
    if (cookie.value === "") requestContext.cookies.delete(cookie.name);
    else requestContext.cookies.set(cookie.name, { name: cookie.name, value: cookie.value });
  },
  delete: (name: string) => {
    requestContext.cookies.delete(name);
  },
};
