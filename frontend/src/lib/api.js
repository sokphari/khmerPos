export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem("auth_token");

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const firstValidationMessage = data?.errors
      ? Object.values(data.errors)?.flat()?.[0]
      : null;

    const message =
      firstValidationMessage ||
      data?.message ||
      "Request failed.";

    throw new Error(message);
  }

  return data;
}

export function getPaginatorItems(response) {
  return response?.data?.data || [];
}

export function getResponseData(response) {
  return response?.data || null;
}