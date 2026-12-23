import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SystemSettingsPage from "@/app/(backoffice)/admin/settings/page";
import { systemSettingsAdmin } from "@/services/content-admin.service";
import { useAuthStore } from "@/stores/auth-store";

vi.mock("@/services/content-admin.service", () => ({ systemSettingsAdmin: { get: vi.fn(), update: vi.fn() } }));

const get = vi.mocked(systemSettingsAdmin.get);
const update = vi.mocked(systemSettingsAdmin.update);
const ok = { success: true, message: "", errorCode: null, errors: [] };
const label = "Tự động phát hành tin tức tạo từ bài đăng trên fanpage";

function login(permissions: string[]) {
  useAuthStore.getState().setAuth({ id: "u-1", userName: "admin", email: "admin@test.local", permissions }, "acc", "ref");
}

beforeEach(() => {
  vi.clearAllMocks();
  get.mockResolvedValue({ ...ok, data: { facebookAutoPublish: false, updatedDate: null, updatedBy: null } });
  update.mockResolvedValue({ ...ok, data: null });
});

describe("Admin system settings page", () => {
  it("turns on auto publishing of Facebook news", async () => {
    login(["SYSTEMSETTINGS.GET", "SYSTEMSETTINGS.UPDATE"]);
    render(<SystemSettingsPage />);

    const box = await screen.findByLabelText(label);
    expect(box).not.toBeChecked();
    const save = screen.getByRole("button", { name: "Lưu cấu hình" });
    expect(save).toBeDisabled();

    await userEvent.click(box);
    expect(screen.getByText(/vẫn lưu nháp/)).toBeInTheDocument();
    await userEvent.click(save);
    expect(update).toHaveBeenCalledExactlyOnceWith({ facebookAutoPublish: true });
    await waitFor(() => expect(get).toHaveBeenCalledTimes(2));
  });

  it("is read-only without the update permission", async () => {
    login(["SYSTEMSETTINGS.GET"]);
    get.mockResolvedValue({ ...ok, data: { facebookAutoPublish: true, updatedDate: "2026-12-23T01:00:00Z", updatedBy: "u-1" } });
    render(<SystemSettingsPage />);

    const box = await screen.findByLabelText(label);
    expect(box).toBeChecked();
    expect(box).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Lưu cấu hình" })).not.toBeInTheDocument();
  });
});
