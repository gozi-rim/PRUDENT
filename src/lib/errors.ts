interface ErrorLike {
  code?: string;
  message?: string;
  details?: string;
}

/**
 * Converts technical database, auth, or network errors into short, plain English.
 * Never exposes raw SQL, PostgreSQL, Supabase, or stack trace messages to users.
 */
export function toFriendlyError(
  err: unknown,
  fallback = "Something went wrong. Please try again."
): string {
  const errorObj = (typeof err === "object" && err !== null ? err : {}) as ErrorLike;
  const code = String(errorObj.code ?? "").toUpperCase();
  const message =
    typeof err === "string"
      ? err.toLowerCase()
      : String(errorObj.message ?? "").toLowerCase();

  if (
    code === "42501" ||
    message.includes("row-level security") ||
    message.includes("permission denied")
  ) {
    return "You do not have permission to perform this action.";
  }

  if (
    code === "23505" ||
    message.includes("duplicate key") ||
    message.includes("already exists")
  ) {
    return "A record with that name or reference already exists.";
  }

  if (code === "23503" || message.includes("foreign key")) {
    return "A selected organization or linked record could not be found.";
  }

  if (code === "23514" || message.includes("check constraint")) {
    return "One of the entered values is not valid. Please check your numbers and dates.";
  }

  if (code === "22P02" || message.includes("invalid input syntax")) {
    return "Please check the entered values and try again.";
  }

  if (
    message.includes("invalid login credentials") ||
    message.includes("invalid email or password")
  ) {
    return "Incorrect email or password.";
  }

  if (message.includes("email not confirmed")) {
    return "Your account is not active yet. Please contact an administrator.";
  }

  if (
    message.includes("rate limit") ||
    message.includes("too many requests")
  ) {
    return "Too many attempts. Please wait a moment and try again.";
  }

  if (
    message.includes("fetch failed") ||
    message.includes("network") ||
    message.includes("timeout") ||
    message.includes("abort")
  ) {
    return "Connection issue. Please check your internet and try again.";
  }

  return fallback;
}
