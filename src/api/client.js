const API_BASE = (
  import.meta.env.VITE_API_URL ||
  "https://hotel-reservation-api-production.up.railway.app/api"
).replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status, payload) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.payload = payload;
  }
}

export async function api(path, options = {}) {
  const { token, body, headers = {}, ...requestOptions } = options;
  const requestHeaders = new Headers(headers);
  if (token) requestHeaders.set("Authorization", `Bearer ${token}`);

  let requestBody = body;
  if (body && !(body instanceof FormData)) {
    requestHeaders.set("Content-Type", "application/json");
    requestBody = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...requestOptions,
      headers: requestHeaders,
      body: requestBody,
    });
  } catch {
    throw new ApiError(
      `Unable to reach the API at ${API_BASE}. Check that the backend is running.`,
      0,
    );
  }

  const payload =
    response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      payload?.message || `Request failed (${response.status})`,
      response.status,
      payload,
    );
  }
  return payload;
}

export function queryString(values) {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "")
      params.set(key, String(value));
  });
  const query = params.toString();
  return query ? `?${query}` : "";
}

export function toFormData(values, files = []) {
  const form = new FormData();
  Object.entries(values).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (Array.isArray(value)) form.append(key, JSON.stringify(value));
    else form.append(key, String(value));
  });
  files.forEach((file) => form.append("images", file));
  return form;
}

export { API_BASE };
