const base = import.meta.env.VITE_API_URL || "http://localhost:3000/api/v1";

export async function api(path, { method = "GET", token, body, signal } = {}) {
  const headers = {};
  if (token) headers.Authorization = "Bearer " + token;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(base + path, { method, headers, body: JSON.stringify(body), signal });
  if (response.status === 401 && token) window.dispatchEvent(new CustomEvent("swiftparcel:expired", { detail: token }));
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.message || "The request failed.");
    error.status = response.status;
    throw error;
  }
  return result.data;
}
