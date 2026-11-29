export const TEMPORARY_FAILURE_MESSAGE =
  "Temporary failure: we could not refresh your LinkedIn feed. Please try again in a few minutes.";

export function getFeedErrorMessage(error, {
  temporaryFailure = TEMPORARY_FAILURE_MESSAGE,
  cooldown = "Refresh cooldown is active. Please wait before forcing another refresh.",
} = {}) {
  const code = error?.error || error?.code || error?.data?.error;
  if (code === "REFRESH_COOLDOWN_ACTIVE") {
    return cooldown;
  }
  const status = Number(error?.status || error?.data?.status);
  const message = typeof error?.message === "string" ? error.message : "";
  if (status >= 500 || !message || /^[A-Z][A-Z0-9_]+$/.test(message)) {
    return temporaryFailure;
  }
  return message;
}
