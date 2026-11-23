/** Typed fetch client for /api. Field problems (422) come back as FieldErrors. */

export class FieldErrors extends Error {
  constructor(public errors: Record<string, string>) {
    super("Check the highlighted fields");
  }
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T>(method: string, path: string, body?: unknown): Promise<T> {
  const url = new URL(`/api${path}`, window.location.origin);
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Couldn't reach Accountable. Check that it is running.");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (response.status === 422 && data && typeof data === "object" && !("detail" in data)) {
    throw new FieldErrors(data as Record<string, string>);
  }
  if (!response.ok) {
    const detail = data && typeof data.detail === "string" ? data.detail : "Something went wrong. Try again.";
    throw new ApiError(response.status, detail);
  }
  return data as T;
}
