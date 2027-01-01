import { getPublicApiErrorMessage } from "./error-contract";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// Bound requests, including response parsing.
export async function getJson(path, signal, validateResponse) {
  const controller = new AbortController();
  const cancel = () => controller.abort();

  if (signal?.aborted) cancel();
  else signal?.addEventListener("abort", cancel, { once: true });

  const timeout = setTimeout(cancel, 10000);

  try {
    return await requestJson(
      path,
      controller.signal,
      validateResponse,
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", cancel);
  }
}

async function requestJson(path, signal, validateResponse) {
  const response = await fetch(path, {
    headers: {
      Accept: "application/json",
    },
    signal,
  });

  if (!response.ok) {
    let message = "The request could not be completed.";

    try {
      const errorPayload = await response.json();
      message = getPublicApiErrorMessage(errorPayload) ?? message;
    } catch {
      // Keep the safe fallback when the response is not valid JSON.
    }

    throw new ApiError(message, response.status);
  }

  const responsePayload = await response.json();

  return validateResponse(responsePayload);
}
