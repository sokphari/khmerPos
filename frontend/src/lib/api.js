export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api/v1";

export async function apiRequest(path, options = {}) {
  const token = localStorage.getItem("auth_token");
  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, 10000);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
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

      throw new Error(
        firstValidationMessage ||
          data?.message ||
          `Request failed with status ${response.status}`
      );
    }

    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error(
        `Request timeout for ${path}. Check Laravel backend and API route.`
      );
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function getPaginatorItems(response) {
  return response?.data?.data || [];
}

export function getResponseData(response) {
  return response?.data || null;
}