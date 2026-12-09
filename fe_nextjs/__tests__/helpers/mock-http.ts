import { AxiosError, AxiosHeaders, type InternalAxiosRequestConfig } from "axios";
import { vi } from "vitest";

export type Reply = { status: number; data: unknown };
export type Handler = (config: InternalAxiosRequestConfig) => Reply | Promise<Reply>;

/**
 * Network double for every axios client made by lib/http.createHttpClient.
 * Use with: vi.mock("@/lib/http", async (orig) => withMockAdapter(await orig()))
 */
export const network = {
  handler: vi.fn<Handler>(),
  calls: [] as InternalAxiosRequestConfig[],
  reset() {
    this.handler.mockReset();
    this.calls = [];
  },
};

export function withMockAdapter<T extends { createHttpClient: (...a: never[]) => unknown }>(actual: T): T {
  return {
    ...actual,
    createHttpClient: (...args: never[]) => {
      const instance = actual.createHttpClient(...args) as { defaults: { adapter: unknown } };
      instance.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
        network.calls.push(config);
        const reply = await network.handler(config);
        const response = { status: reply.status, statusText: "", headers: {}, config, data: reply.data };
        if (reply.status >= 400) {
          throw new AxiosError("Request failed", "ERR_BAD_RESPONSE", config, null, response);
        }
        return response;
      };
      return instance;
    },
  };
}

export const ok = (data: unknown = null, message = "OK"): Reply => ({ status: 200, data: { success: true, data, message, errorCode: null, errors: [] } });
export const fail = (status: number, errorCode: number, message = "Lỗi.", errors: unknown[] = []): Reply =>
  ({ status, data: { success: false, data: null, message, errorCode, errors } });

export const pathOf = (c: InternalAxiosRequestConfig) => c.url ?? "";
export const bodyOf = (c: InternalAxiosRequestConfig) => (typeof c.data === "string" ? JSON.parse(c.data) : c.data);

export const emptyHeaders = () => new AxiosHeaders();
