import { vi } from "vitest";

export const toast = Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() });
export const toastMock = { default: toast };
