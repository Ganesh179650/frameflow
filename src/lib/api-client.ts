export interface ApiErrorBody {
  error: { code: string; message: string };
}

export function apiErrorMessage(body: unknown, fallback = "Something went wrong. Please try again."): string {
  if (body && typeof body === "object" && "error" in body) {
    const err = (body as ApiErrorBody).error;
    if (err && typeof err.message === "string") return err.message;
  }
  return fallback;
}

export async function apiFetch<T>(input: string, init?: RequestInit): Promise<T> {
  const res = await fetch(input, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      /* non-JSON error body */
    }
    throw new Error(apiErrorMessage(body));
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
