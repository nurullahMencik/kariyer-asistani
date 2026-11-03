import type { MessageKey, Vars } from "@/lib/i18n";
import type { UiError } from "./assistant-context";

export function errorMessage(t: (key: MessageKey, vars?: Vars) => string, error: UiError): string {
  if (error.code === "rate_limited" && error.retryAfterSeconds) {
    return t("error.rate_limited.retry", { seconds: error.retryAfterSeconds });
  }
  return t(`error.${error.code}` as MessageKey);
}
