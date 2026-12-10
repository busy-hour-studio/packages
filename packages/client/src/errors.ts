import type { components } from "./generated/openapi";

export type WireErrorCode = components["schemas"]["WireErrorCode"];
export type WireError = components["schemas"]["WireError"];

export type BusyHourErrorCode =
  WireErrorCode | "NETWORK_ERROR" | "UNKNOWN_ERROR";

export class BusyHourError extends Error {
  readonly code: BusyHourErrorCode;
  readonly status: number;

  constructor(
    code: BusyHourErrorCode,
    message: string,
    status: number,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = "BusyHourError";
    this.code = code;
    this.status = status;
  }
}

export function isBusyHourError(value: unknown): value is BusyHourError {
  return value instanceof BusyHourError;
}

export function toBusyHourError(
  errorBody: unknown,
  status: number
): BusyHourError {
  if (
    errorBody !== null &&
    typeof errorBody === "object" &&
    "error" in errorBody &&
    errorBody.error !== null &&
    typeof errorBody.error === "object"
  ) {
    const err = errorBody.error as { code?: unknown; message?: unknown };
    if (typeof err.code === "string" && typeof err.message === "string") {
      return new BusyHourError(err.code as WireErrorCode, err.message, status);
    }
  }

  return new BusyHourError(
    "UNKNOWN_ERROR",
    `Request failed with status ${status}`,
    status
  );
}
