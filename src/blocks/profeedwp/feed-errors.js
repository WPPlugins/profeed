export const TEMPORARY_FAILURE_MESSAGE =
  "Temporary failure: we could not refresh your LinkedIn feed. Please try again in a few minutes.";

export function getFeedErrorMessage(error, translate = (message) => message) {
  const code = error?.error || error?.code || error?.data?.error;
  if (code === "REFRESH_COOLDOWN_ACTIVE") {
    return translate(
      "Refresh cooldown is active. Please wait before forcing another refresh.",
      "profeed",
    );
  }
  const status = Number(error?.status || error?.data?.status);
  const message = typeof error?.message === "string" ? error.message : "";
  if (status >= 500 || !message || /^[A-Z][A-Z0-9_]+$/.test(message)) {
    return translate(TEMPORARY_FAILURE_MESSAGE, "profeed");
  }
  return message;
}
