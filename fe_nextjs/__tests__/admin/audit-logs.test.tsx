import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AuditLogsPage from "@/app/(backoffice)/admin/audit-logs/page";
import { auditLogService } from "@/services/audit-log.service";
import { useAuthStore } from "@/stores/auth-store";
import { grafanaTraceUrl } from "@/lib/grafana";
import { resetNavigation } from "../helpers/next-navigation";

vi.mock("next/navigation", async () => (await import("../helpers/next-navigation")).navigationMock);

vi.mock("@/services/audit-log.service", () => ({
  auditLogService: {
    list: vi.fn(),
    getById: vi.fn(),
  },
}));

describe("Admin Audit Logs page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetNavigation();
    window.history.replaceState(null, "", "/admin/audit-logs/");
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
            actorType: "User",
            source: null,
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
        actorType: "User",
        source: null,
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
    await user.selectOptions(screen.getByLabelText("Hành động"), "Login");

    await waitFor(() => {
      expect(auditLogService.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ action: "Login", page: 1 }),
      );
    });
  });

  it("reads filters from the URL, names system sources, and shows the history of an object", async () => {
    const user = userEvent.setup();
    const entityId = "0b1f7c1e-8f0a-4c69-9a35-2f5f3f0a1b2c";
    const row = {
      id: "log-2", userId: null, userName: null, actorType: "System", source: "FacebookImport", action: "Create",
      entityName: "Post", entityId, changedColumns: [], ipAddress: null, requestPath: null, httpMethod: null,
      traceId: "abc123", createdAt: "2026-12-20T10:00:00Z",
    };
    const envelope = { success: true, message: "", errorCode: null, errors: [] };
    vi.mocked(auditLogService.list).mockResolvedValue({
      ...envelope, data: { items: [row], totalCount: 1, page: 1, pageSize: 20, entityNames: ["Post"] },
    });
    vi.mocked(auditLogService.getById).mockResolvedValue({
      ...envelope, data: { ...row, oldValues: null, newValues: { Title: "Tin" }, userAgent: null, relatedLogs: [] },
    });
    resetNavigation("traceId=abc123&actorType=System");

    render(<AuditLogsPage />);

    expect(await screen.findByText("Hệ thống · FacebookImport")).toBeInTheDocument();
    expect(auditLogService.list).toHaveBeenLastCalledWith(expect.objectContaining({ traceId: "abc123", actorType: "System" }));

    await user.click(screen.getByTitle("Xem chi tiết trước/sau"));
    await user.click(await screen.findByRole("button", { name: "Lịch sử đối tượng" }));

    await waitFor(() => {
      expect(auditLogService.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ entityId, entityName: undefined, traceId: undefined, actorType: undefined }),
      );
    });
    expect(window.location.search).toBe(`?entityId=${entityId}`);
  });

  it("links to Grafana around the time of the request, only when it is configured", () => {
    expect(grafanaTraceUrl("abc", "2026-12-20T10:00:00Z", "")).toBeNull();
    expect(grafanaTraceUrl(null, "2026-12-20T10:00:00Z", "http://g")).toBeNull();
    const at = Date.parse("2026-12-20T10:00:00Z");
    expect(grafanaTraceUrl("abc", "2026-12-20T10:00:00Z", "http://g")).toBe(
      `http://g/d/trace-lookup?var-traceId=abc&from=${at - 1_800_000}&to=${at + 1_800_000}`,
    );
  });
});
