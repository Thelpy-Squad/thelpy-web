import type { ApiClient } from "./client";
import { createHttpApi } from "./http";
import { createMockApi } from "./mock";

export const API_MODE: "mock" | "http" = process.env.NEXT_PUBLIC_API_MODE === "http" ? "http" : "mock";

export const api: ApiClient =
  API_MODE === "http" ? createHttpApi(process.env.NEXT_PUBLIC_API_URL ?? "") : createMockApi();

export type { ApiClient } from "./client";
export { ApiError } from "./errors";
export type * from "./types";
