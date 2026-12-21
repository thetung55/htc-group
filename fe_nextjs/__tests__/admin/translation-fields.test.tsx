import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { navigationMock, resetNavigation } from "../helpers/next-navigation";
import { toast, toastMock } from "../helpers/toast";

vi.mock("next/navigation", () => navigationMock);
vi.mock("react-hot-toast", () => toastMock);

// Keep RichEditor deterministic in jsdom while asserting the exact HTML value passed in/out.
vi.mock("@/components/admin/rich-editor", () => ({
  RichEditor: ({ value, onChange, placeholder }: { value: string; onChange: (html: string) => void; placeholder?: string }) => (
    <textarea
      data-testid="rich-editor"
      aria-label={placeholder ?? "Nội dung HTML"}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));

vi.mock("@/components/admin/media-picker", () => ({
  MediaField: () => <div data-testid="media-field" />,
  GalleryField: () => <div data-testid="gallery-field" />,
}));

const mocks = vi.hoisted(() => ({
  preview: vi.fn(),
  projectCreate: vi.fn(),
  projectUpdate: vi.fn(),
  projectTypesList: vi.fn(),
  productCreate: vi.fn(),
  productUpdate: vi.fn(),
  categoriesList: vi.fn(),
}));

vi.mock("@/services/content-admin.service", () => ({
  translationAdmin: {
    preview: mocks.preview,
  },
  projectAdmin: {
    create: mocks.projectCreate,
    update: mocks.projectUpdate,
  },
  projectTypeAdmin: {
    list: mocks.projectTypesList,
  },
  productAdmin: {
    create: mocks.productCreate,
    update: mocks.productUpdate,
  },
  categoryAdmin: () => ({
    list: mocks.categoriesList,
  }),
}));

import { ProjectForm } from "@/components/admin/project-form";
import { ProductForm } from "@/components/admin/product-form";
import type { AdminProjectDetail } from "@/types/admin-content";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const sampleProject: AdminProjectDetail = {
  id: "proj-1",
  title: "Dự án Ánh sáng Sky Bar",
  titleEn: "Manual EN Sky Bar",
  slug: "du-an-anh-sang-sky-bar",
  kind: "Project",
  projectTypeId: null,
  projectType: null,
  areaSqm: 110,
  excerpt: "Thi công trọn gói ánh sáng sân khấu.",
  excerptEn: "",
  contentHtml: '<p>Xem <a href="/du-an/sky-bar/">chi tiết</a></p><figure><img src="/uploads/stage.webp" alt="stage" /><figcaption>Đèn sân khấu</figcaption></figure>',
  contentHtmlEn: "",
  coverMediaId: null,
  coverUrl: null,
  isSticky: false,
  publishStatus: "Published",
  publishedAt: "2026-12-01T00:00:00Z",
  viewCount: 10,
  seoTitle: "Dự án Sky Bar HTC Light",
  seoTitleEn: "",
  seoDescription: "Hệ thống ánh sáng bar chuyên nghiệp.",
  seoDescriptionEn: "",
  createdDate: "2026-12-01T00:00:00Z",
  updatedDate: "2026-12-01T00:00:00Z",
};

describe("Admin AI quick translation fields", () => {
  beforeEach(() => {
    resetNavigation();
    vi.clearAllMocks();
    mocks.projectTypesList.mockResolvedValue({ success: true, data: [] });
    mocks.categoriesList.mockResolvedValue({ success: true, data: [] });
  });

  it("fills only empty *En fields, preserves manual edits and rich HTML markup, and never auto-saves", async () => {
    const user = userEvent.setup();
    const translatedHtml =
      '<p>View <a href="/du-an/sky-bar/">details</a></p><figure><img src="/uploads/stage.webp" alt="stage" /><figcaption>Stage lights</figcaption></figure>';

    mocks.preview.mockResolvedValueOnce({
      success: true,
      data: {
        fields: {
          excerptEn: "Turnkey stage lighting installation.",
          contentHtmlEn: translatedHtml,
          seoTitleEn: "Sky Bar Project HTC Light",
          seoDescriptionEn: "Professional bar lighting system.",
        },
      },
    });

    render(<ProjectForm initial={sampleProject} />);

    await user.click(screen.getByRole("button", { name: /Dịch sang tiếng Anh/i }));

    await waitFor(() => expect(mocks.preview).toHaveBeenCalledTimes(1));
    const callArg = mocks.preview.mock.calls[0][0];
    expect(callArg.resource).toBe("project");
    expect(callArg.id).toBe("proj-1");
    // Already-filled titleEn MUST NOT be requested for bulk translate
    expect(callArg.fields.title).toBeUndefined();
    expect(callArg.fields.excerpt).toBe(sampleProject.excerpt);
    expect(callArg.fields.contentHtml).toBe(sampleProject.contentHtml);
    expect(callArg.fields.seoTitle).toBe(sampleProject.seoTitle);
    expect(callArg.fields.seoDescription).toBe(sampleProject.seoDescription);

    // Switches to EN tab or displays EN inputs with manual titleEn preserved
    expect((screen.getByRole("textbox", { name: /^Tiêu đề dự án \(EN\)$/i }) as HTMLInputElement).value).toBe("Manual EN Sky Bar");
    expect((screen.getByRole("textbox", { name: /^Tóm tắt \(EN\)$/i }) as HTMLTextAreaElement).value).toBe("Turnkey stage lighting installation.");
    expect((screen.getByTestId("rich-editor") as HTMLTextAreaElement).value).toContain('href="/du-an/sky-bar/"');
    expect((screen.getByTestId("rich-editor") as HTMLTextAreaElement).value).toContain('src="/uploads/stage.webp"');
    expect((screen.getByRole("textbox", { name: /^Tiêu đề SEO \(EN\)$/i }) as HTMLInputElement).value).toBe("Sky Bar Project HTC Light");

    // Never saves automatically
    expect(mocks.projectUpdate).not.toHaveBeenCalled();
    expect(mocks.projectCreate).not.toHaveBeenCalled();
  });

  it("allows per-field re-translation without overwriting other manual English edits", async () => {
    const user = userEvent.setup();
    mocks.preview.mockResolvedValueOnce({
      success: true,
      data: { fields: { titleEn: "AI Sky Bar Lighting Project" } },
    });

    render(<ProjectForm initial={{ ...sampleProject, excerptEn: "Keep this manual excerpt" }} />);

    await user.click(screen.getByRole("tab", { name: /Tiếng Anh/i }));
    await user.click(screen.getByRole("button", { name: /Dịch lại Tiêu đề dự án \(EN\)/i }));

    await waitFor(() => expect(mocks.preview).toHaveBeenCalledTimes(1));
    expect(mocks.preview).toHaveBeenCalledWith({
      resource: "project",
      id: "proj-1",
      fields: { title: sampleProject.title },
    });

    expect((screen.getByRole("textbox", { name: /^Tiêu đề dự án \(EN\)$/i }) as HTMLInputElement).value).toBe("AI Sky Bar Lighting Project");
    expect((screen.getByRole("textbox", { name: /^Tóm tắt \(EN\)$/i }) as HTMLTextAreaElement).value).toBe("Keep this manual excerpt");
  });

  it("discards stale translation response if the Vietnamese source changed mid-flight", async () => {
    const user = userEvent.setup();
    const pending = deferred<{ success: boolean; data: { fields: Record<string, string> } }>();
    mocks.preview.mockReturnValueOnce(pending.promise);

    render(<ProjectForm />);

    const titleInput = screen.getByRole("textbox", { name: /^Tiêu đề dự án$/i });
    await user.type(titleInput, "Dự án bản đầu");
    await user.click(screen.getByRole("button", { name: /Dịch sang tiếng Anh/i }));

    // While translation is in flight, editor modifies the Vietnamese source
    await user.clear(titleInput);
    await user.type(titleInput, "Dự án bản đã sửa");

    pending.resolve({
      success: true,
      data: { fields: { titleEn: "Stale Old Draft" } },
    });

    await waitFor(() => expect(mocks.preview).toHaveBeenCalledTimes(1));
    // Switch to EN tab and confirm stale result was discarded
    await user.click(screen.getByRole("tab", { name: /Tiếng Anh/i }));
    expect((screen.getByRole("textbox", { name: /^Tiêu đề dự án \(EN\)$/i }) as HTMLInputElement).value).toBe("");
  });

  it("preserves manual English input typed while bulk translation is in flight", async () => {
    const user = userEvent.setup();
    const pending = deferred<{ success: boolean; data: { fields: Record<string, string> } }>();
    mocks.preview.mockReturnValueOnce(pending.promise);

    render(<ProjectForm />);

    await user.type(screen.getByRole("textbox", { name: /^Tiêu đề dự án$/i }), "Dự án Bar Sài Gòn");
    await user.click(screen.getByRole("button", { name: /Dịch sang tiếng Anh/i }));

    // Editor switches to EN tab and manually types English while AI is still running
    await user.click(screen.getByRole("tab", { name: /Tiếng Anh/i }));
    await user.type(screen.getByRole("textbox", { name: /^Tiêu đề dự án \(EN\)$/i }), "Hand-typed Saigon Bar");

    pending.resolve({
      success: true,
      data: { fields: { titleEn: "AI Saigon Bar" } },
    });

    await waitFor(() => expect(mocks.preview).toHaveBeenCalledTimes(1));
    expect((screen.getByRole("textbox", { name: /^Tiêu đề dự án \(EN\)$/i }) as HTMLInputElement).value).toBe("Hand-typed Saigon Bar");
  });

  it("keeps form usable for manual English input and saving when translation fails or times out", async () => {
    const user = userEvent.setup();
    mocks.preview.mockRejectedValueOnce({
      response: { status: 504, data: { success: false, errorCode: 3106, message: "Translation provider timed out." } },
    });
    mocks.projectCreate.mockResolvedValueOnce({ success: true, data: { id: "new-proj-1" } });

    render(<ProjectForm />);

    await user.type(screen.getByRole("textbox", { name: /^Tiêu đề dự án$/i }), "Dự án Karaoke VIP");
    await user.click(screen.getByRole("button", { name: /Dịch sang tiếng Anh/i }));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());

    // Vietnamese input is preserved; admin can switch to EN, type manually, and save normally
    expect((screen.getByRole("textbox", { name: /^Tiêu đề dự án$/i }) as HTMLInputElement).value).toBe("Dự án Karaoke VIP");

    await user.click(screen.getByRole("tab", { name: /Tiếng Anh/i }));
    await user.type(screen.getByRole("textbox", { name: /^Tiêu đề dự án \(EN\)$/i }), "VIP Karaoke Project");
    await user.click(screen.getByRole("button", { name: /Tạo dự án/i }));

    await waitFor(() => expect(mocks.projectCreate).toHaveBeenCalledTimes(1));
    expect(mocks.projectCreate.mock.calls[0][0]).toMatchObject({
      title: "Dự án Karaoke VIP",
      titleEn: "VIP Karaoke Project",
    });
  });

  it("translates dynamic product specification rows alongside standard fields", async () => {
    const user = userEvent.setup();
    mocks.preview.mockResolvedValueOnce({
      success: true,
      data: {
        fields: {
          nameEn: "Beam 300W Moving Head",
          specLabelEn_0: "Power",
          specValueEn_0: "300W LED",
        },
      },
    });

    render(<ProductForm />);

    await user.type(screen.getByRole("textbox", { name: /^Tên sản phẩm$/i }), "Đèn Beam 300W");
    await user.click(screen.getByRole("button", { name: /Thêm thông số/i }));
    await user.type(screen.getByLabelText("Tên thông số 1"), "Công suất");
    await user.type(screen.getByLabelText("Giá trị thông số 1"), "300W LED");

    await user.click(screen.getByRole("button", { name: /Dịch sang tiếng Anh/i }));

    await waitFor(() => expect(mocks.preview).toHaveBeenCalledTimes(1));
    expect(mocks.preview).toHaveBeenCalledWith({
      resource: "product",
      id: null,
      fields: {
        name: "Đèn Beam 300W",
        specLabel_0: "Công suất",
        specValue_0: "300W LED",
      },
    });

    expect((screen.getByRole("textbox", { name: /^Tên sản phẩm \(EN\)$/i }) as HTMLInputElement).value).toBe("Beam 300W Moving Head");
    expect((screen.getByLabelText("Tên thông số EN 1") as HTMLInputElement).value).toBe("Power");
    expect((screen.getByLabelText("Giá trị thông số EN 1") as HTMLInputElement).value).toBe("300W LED");
  });

  it("preserves manual English edit made during an in-flight per-field re-translation", async () => {
    const user = userEvent.setup();
    const pending = deferred<{ success: boolean; data: { fields: Record<string, string> } }>();
    mocks.preview.mockReturnValueOnce(pending.promise);

    render(<ProjectForm initial={sampleProject} />);

    await user.click(screen.getByRole("tab", { name: /Tiếng Anh/i }));
    await user.click(screen.getByRole("button", { name: /Dịch lại Tiêu đề dự án \(EN\)/i }));

    const titleEnInput = screen.getByRole("textbox", { name: /^Tiêu đề dự án \(EN\)$/i });
    await user.clear(titleEnInput);
    await user.type(titleEnInput, "Edited While Retranslating");

    pending.resolve({
      success: true,
      data: { fields: { titleEn: "Late AI Result" } },
    });

    await waitFor(() => expect(mocks.preview).toHaveBeenCalledTimes(1));
    expect((titleEnInput as HTMLInputElement).value).toBe("Edited While Retranslating");
  });

  it("suppresses toast and state updates when the form unmounts before translation completes", async () => {
    const user = userEvent.setup();
    const pending = deferred<{ success: boolean; data: { fields: Record<string, string> } }>();
    mocks.preview.mockReturnValueOnce(pending.promise);

    const { unmount } = render(<ProjectForm initial={sampleProject} />);
    await user.click(screen.getByRole("button", { name: /Dịch sang tiếng Anh/i }));
    unmount();

    pending.resolve({
      success: true,
      data: { fields: { excerptEn: "Should not trigger toast" } },
    });
    await Promise.resolve();
    await Promise.resolve();

    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });
});
