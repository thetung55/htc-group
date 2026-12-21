import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AuditLogsPage from "@/app/(backoffice)/admin/audit-logs/page";
import { auditLogService } from "@/services/audit-log.service";
import { useAuthStore } from "@/stores/auth-store";

vi.mock("@/services/audit-log.service", () => ({
  auditLogService: {
    list: vi.fn(),
    getById: vi.fn(),
  },
}));

describe("Admin Audit Logs page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      user: {
        id: "u-1",
        userName: "admin",
        email: "admin@test.local",
        permissions: ["AUDITLOGS.GETALL", "AUDITLOGS.GETBYID"],
      },
      accessToken: "token",
      refreshToken: "refresh",
      isAuthenticated: true,
    });
  });

  it("renders audit log rows, filters by action, and opens Before/After diff modal", async () => {
    const user = userEvent.setup();

    vi.mocked(auditLogService.list).mockResolvedValue({
      success: true,
      message: "",
      errorCode: null,
      errors: [],
      data: {
        items: [
          {
            id: "log-1",
            userId: "u-1",
            userName: "admin",
            action: "Update",
            entityName: "Product",
            entityId: "prod-99",
            changedColumns: ["Name", "Price"],
            ipAddress: "10.0.0.1",
            requestPath: "/api/admin/products/prod-99",
            httpMethod: "PUT",
            traceId: "trace-xyz",
            createdAt: "2026-12-11T16:30:00Z",
          },
        ],
        totalCount: 1,
        page: 1,
        pageSize: 20,
        entityNames: ["Auth", "Product"],
      },
    });

    vi.mocked(auditLogService.getById).mockResolvedValue({
      success: true,
      message: "",
      errorCode: null,
      errors: [],
      data: {
        id: "log-1",
        userId: "u-1",
        userName: "admin",
        action: "Update",
        entityName: "Product",
        entityId: "prod-99",
        changedColumns: ["Name", "Price"],
        oldValues: { Name: "Đèn cũ", Price: 1000000 },
        newValues: { Name: "Đèn mới", Price: 1500000 },
        ipAddress: "10.0.0.1",
        userAgent: "Mozilla/5.0",
        requestPath: "/api/admin/products/prod-99",
        httpMethod: "PUT",
        traceId: "trace-xyz",
        createdAt: "2026-12-11T16:30:00Z",
        relatedLogs: [],
      },
    });

    render(<AuditLogsPage />);

    expect(await screen.findByText("prod-99")).toBeInTheDocument();
    expect(screen.getByText("Name, Price")).toBeInTheDocument();

    // Open detail modal and verify Before / After values
    await user.click(screen.getByTitle("Xem chi tiết trước/sau"));

    expect(await screen.findByText("Đèn cũ")).toBeInTheDocument();
    expect(screen.getByText("Đèn mới")).toBeInTheDocument();
    expect(screen.getByText("1000000")).toBeInTheDocument();
    expect(screen.getByText("1500000")).toBeInTheDocument();

    // Close modal and filter by action
    await user.keyboard("{Escape}");
    await user.click(screen.getByRole("button", { name: "Lọc nâng cao" }));
    await user.selectOptions(screen.getByLabelText("Hành động"), "Login");
    await user.click(screen.getByRole("button", { name: "Áp dụng" }));

    await waitFor(() => {
      expect(auditLogService.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ action: "Login", page: 1 }),
      );
    });
  });
});
