import type { Metadata } from "next";
import { aboutContent, company, contactIntro, footerPolicyLinks, homeContent, mainNav, type NavItem } from "./site-config";

export type Locale = "vi" | "en";

export const DEFAULT_LOCALE: Locale = "vi";
export const SUPPORTED_LOCALES: readonly Locale[] = ["vi", "en"] as const;

export function isLocale(value: string | undefined | null): value is Locale {
  return value === "vi" || value === "en";
}

export function normalizeLocale(value: string | undefined | null): Locale {
  return value === "en" ? "en" : "vi";
}

function splitUrl(input: string): { path: string; suffix: string } {
  const match = input.match(/^([^?#]*)(.*)$/);
  return { path: match?.[1] ?? "/", suffix: match?.[2] ?? "" };
}

function stripLocalePrefix(pathname: string): string {
  const clean = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const stripped = clean.replace(/^\/(?:vi|en)(?=\/|$)/i, "") || "/";
  return stripped.startsWith("/") ? stripped : `/${stripped}`;
}

function ensureTrailingSlash(pathname: string): string {
  if (pathname === "/") return "/";
  return pathname.endsWith("/") ? pathname : `${pathname}/`;
}

/**
 * Produces canonical public URLs with trailing slashes:
 * - VI stays at root (`/`, `/du-an/`, `/du-an/?type=bar`)
 * - EN uses `/en/` prefix (`/en/`, `/en/du-an/`, `/en/du-an/?type=bar`)
 */
export function localizedHref(input: string, locale: Locale): string {
  if (/^(?:https?:|mailto:|tel:|#)/i.test(input)) return input;
  const { path, suffix } = splitUrl(input);
  const basePath = ensureTrailingSlash(stripLocalePrefix(path));
  const localizedPath = locale === "en" ? (basePath === "/" ? "/en/" : `/en${basePath}`) : basePath;
  return `${localizedPath}${suffix}`;
}

/** Builds the alternate-language URL for the current route, preserving query params (without leading '?'). */
export function switchLocaleHref(pathname: string, rawSearch: string, targetLocale: Locale): string {
  const query = rawSearch ? (rawSearch.startsWith("?") ? rawSearch : `?${rawSearch}`) : "";
  return localizedHref(`${pathname}${query}`, targetLocale);
}

/** Metadata alternates with canonical URL and hreflang links (`vi`, `en`, `x-default`). */
export function buildLanguageAlternates(path: string, locale: Locale): NonNullable<Metadata["alternates"]> {
  return {
    canonical: localizedHref(path, locale),
    languages: {
      vi: localizedHref(path, "vi"),
      en: localizedHref(path, "en"),
      "x-default": localizedHref(path, "vi"),
    },
  };
}

export function getLocalizedNav(locale: Locale): NavItem[] {
  const d = getDictionary(locale);
  const labels: Record<string, string> = {
    "/": d.nav.home,
    "/ve-chung-toi/": d.nav.about,
    "/du-an/": d.nav.projects,
    "/category/du-an/": d.nav.construction,
    "/category/du-an-thiet-ke/": d.nav.design,
    "/category/tin-tuc/": d.nav.news,
    "/download/": d.nav.download,
    "/lien-he/": d.nav.contact,
  };
  return mainNav
    .filter((item) => !item.hidden)
    .map((item) => ({
      label: labels[item.href] ?? item.label,
      href: localizedHref(item.href, locale),
      children: item.children
        ?.filter((c) => !c.hidden)
        .map((c) => ({
          label: labels[c.href] ?? c.label,
          href: localizedHref(c.href, locale),
        })),
    }));
}

export function getLocalizedPolicyLinks(locale: Locale): NavItem[] {
  const enLabels: Record<string, string> = {
    "/huong-dan-mua-hang/": "Purchasing Guide",
    "/chinh-sach-hoan-tien/": "Refund Policy",
    "/chinh-sach-van-chuyen-hang/": "Shipping Policy",
    "/chinh-sach-mua-hang/": "Purchase Policy",
    "/chinh-sach-bao-mat/": "Privacy Policy",
  };
  return footerPolicyLinks.map((item) => ({
    label: locale === "en" ? (enLabels[item.href] ?? item.label) : item.label,
    href: localizedHref(item.href, locale),
  }));
}

export function getLocalizedHomeContent(locale: Locale) {
  if (locale === "vi") return homeContent;
  return {
    aboutTitle: "About Raven Black",
    aboutParagraphs: [
      "Raven Black Joint Stock Company specializes in designing and building Bar, party, and Beer Garden venues alongside professional stage lighting systems.",
      "Since its founding, Raven Black has prioritized independent research, spatial creativity, and technical innovation with our in-house team of architects and lighting engineers.",
    ],
    aboutStats: [
      { value: "30+", label: "Patents" },
      { value: "70+", label: "Partner Companies" },
    ],
    whyChooseUs: [
      {
        title: "TAILORED LIGHTING CONSULTING",
        text: "With experience delivering over 2,000 lighting projects, we advise with dedication to recommend the most suitable lighting solution for every venue.",
      },
      {
        title: "GENUINE PRODUCTS WITH CO & CQ",
        text: "Every product we supply undergoes strict quality inspection with verified origin and complete CO/CQ import certification.",
      },
      {
        title: "WORRY-FREE WARRANTY POLICY",
        text: "Our gold-standard warranty covers up to 36 months, giving you complete confidence in long-term reliability and performance.",
      },
      {
        title: "24/7 TECHNICAL SUPPORT",
        text: "Always by our clients' side — we commit to 24-hour warranty response and lifetime technical support.",
      },
    ],
    stats: [
      { value: 4, label: "YEARS EXPERIENCE" },
      { value: 2125, label: "CLIENTS" },
      { value: 850, label: "PROJECTS" },
      { value: 42, label: "PARTNERS" },
    ],
  };
}

export function getLocalizedAboutContent(locale: Locale) {
  if (locale === "vi") return aboutContent;
  return {
    intro: getLocalizedHomeContent("en").aboutParagraphs,
    services: [
      {
        title: "Professional Engineering Team",
        text: "Our R&D philosophy focuses on creating distinctive, high-value, innovative lighting solutions that deliver exceptional reliability and performance.",
      },
      {
        title: "Competitive Pricing",
        text: "Strict supplier selection, incoming material inspection, and modern production management ensure optimal cost efficiency for our clients.",
      },
      {
        title: "Responsive Service",
        text: "Our dedicated sales and technical teams deliver fast, accurate consultation and dependable support before and after delivery.",
      },
    ],
    certifications: aboutContent.certifications,
    timeline: [
      {
        label: "Company Founded",
        text: "Founded in 2016, Raven Black specializes in designing and building iconic Bar, Beer Garden, and party venues with synchronized professional stage lighting systems.",
      },
      { label: "Corporate Vision", text: null as string | null },
      { label: "Corporate Mission", text: null as string | null },
      { label: "Corporate Statement", text: null as string | null },
    ],
  };
}

export function getLocalizedContactIntro(locale: Locale): string {
  return locale === "en"
    ? "We look forward to partnering with you and providing high-quality lighting products and services for your next unforgettable venue."
    : contactIntro;
}

export function getLocalizedCompany(locale: Locale) {
  if (locale === "vi") return company;
  return {
    ...company,
    name: "Raven Black Joint Stock Company",
    workingHours: "Morning 8:00–11:00 and Afternoon 14:00–16:00, Monday to Friday (closed Sat & Sun).",
  };
}

const DICTIONARIES = {
  vi: {
    skipToContent: "Bỏ qua đến nội dung",
    nav: {
      home: "Trang chủ",
      about: "Về chúng tôi",
      projects: "Dự án",
      construction: "Thi công",
      design: "Thiết kế",
      news: "Tin tức",
      download: "Download",
      contact: "Liên hệ",
      homeMobile: "Trang chủ",
      moreMobile: "Xem thêm",
      mainAria: "Menu chính",
      mobileAria: "Menu di động",
      footerAria: "Menu chân trang",
      openSearch: "Mở ô tìm kiếm",
      closeMenu: "Đóng menu",
      closeSearch: "Đóng tìm kiếm",
    },
    theme: {
      groupAria: "Chế độ giao diện",
      light: "Sáng",
      dark: "Tối",
    },
    lang: {
      groupAria: "Chọn ngôn ngữ",
      viLabel: "Chuyển sang tiếng Việt",
      enLabel: "Switch to English",
    },
    search: {
      ariaLabel: "Tìm kiếm cho:",
      placeholder: "Tìm kiếm …",
      submitAria: "Tìm kiếm",
      breadcrumb: "Tìm kiếm",
      headingPrefix: "Kết quả tìm kiếm cho:",
      metaTitle: (q: string) => `Kết quả tìm kiếm cho “${q}”`,
      totalCount: (n: number) => `Có ${n} kết quả`,
      emptyTitle: "Không tìm thấy kết quả phù hợp.",
      emptyHintBefore: "Vui lòng thử lại với từ khóa khác, hoặc xem ",
      emptyHintLink: "tất cả dự án",
      emptyHintAfter: ".",
      typeProject: "Dự án",
      typePost: "Bài viết",
      viewDetail: "Xem chi tiết",
      pageOf: (p: number, total: number) => `Trang ${p}/${total}`,
    },
    home: {
      heroBadge: "Thiết kế không gian Bar · Tiệc · Beer Garden",
      heroHeadline: "Thương Hiệu Thiết Kế và Thi Công Bar - Karaoke - Pub - Lounge - BarBeer - Sky Bar - Beer Garden - Hội Trường Tiệc Cưới.",
      heroLead: "Từ ý tưởng 3D đến thi công nội thất & hệ thống ánh sáng sân khấu đồng bộ, biến mỗi điểm đến thành tâm điểm giải trí về đêm.",
      marqueeAria: "Lĩnh vực thiết kế không gian",
      marqueeItems: [
        "THIẾT KẾ & THI CÔNG KHÔNG GIAN QUÁN BAR",
        "BEER GARDEN & CLUB HIỆN ĐẠI",
        "LOUNGE · PUB · KHÔNG GIAN TIỆC ĐẲNG CẤP",
        "HỆ THỐNG ÁNH SÁNG SÂN KHẤU & ĐÈN BAR CHUYÊN NGHIỆP",
        "TRỌN GÓI Ý TƯỞNG 3D ĐẾN BÀN GIAO VẬN HÀNH",
      ],
      projectsEyebrow: "Danh mục công trình tiêu biểu",
      completedProjects: "Dự án đã triển khai",
      barGroupTitle: "Không gian Bar & Nightlife",
      barGroupSubtitle: "Bar · Sky Bar · Lounge · Pub · Karaoke — Ánh sáng sân khấu & kiến trúc giải trí về đêm",
      barGroupCta: "Xem dự án Bar",
      barGroupEmpty: "Các công trình Bar & Nightlife mới nhất đang được cập nhật. Khám phá toàn bộ dự án hoặc liên hệ nhận hồ sơ năng lực.",
      beerGardenGroupTitle: "Không gian Beer Garden & Tiệc",
      beerGardenGroupSubtitle: "Beer Garden · Bar Beer · Hội trường tiệc — Không gian mở phóng khoáng, sôi động & giàu cảm xúc",
      beerGardenGroupCta: "Xem dự án Beer Garden",
      beerGardenGroupEmpty: "Khám phá giải pháp thiết kế Beer Garden & không gian tiệc trọn gói cùng đội ngũ kiến trúc sư Raven Black.",
      exploreDesignCta: "Nhận tư vấn thiết kế",
      viewAll: "Xem tất cả",
      learnMore: "Tìm hiểu thêm",
      whyChooseUs: "Vì Sao Lựa Chọn Chúng Tôi",
      partners: "Đối tác",
      testimonials: "Khách hàng nói về chúng tôi",
      videos: "Video Raven Black",
      consultationTitle: "Đăng ký tư vấn",
      consultationIntro: "Chia sẻ loại hình, quy mô và nhu cầu của bạn. Đội ngũ của chúng tôi sẽ liên hệ để tư vấn giải pháp thiết kế và thi công phù hợp.",
      consultationSubmit: "Gửi yêu cầu tư vấn",
    },
    lighting: {
      onLabel: "Đèn Bar: Bật",
      offLabel: "Đèn Bar: Tắt",
      enableAria: "Bật hiệu ứng ánh sáng không gian Bar",
      pauseAria: "Tạm dừng hiệu ứng ánh sáng không gian Bar",
    },
    about: {
      title: "Về chúng tôi",
      servicesTitle: "Dịch Vụ Của Chúng Tôi",
      certificationsAria: "Chứng nhận",
      contactCta: "Liên hệ với chúng tôi",
      journeyTitle: (brand: string) => `Hành trình ${brand}`,
      updating: "Nội dung đang được cập nhật.",
    },
    projects: {
      title: "Dự án",
      titleWithType: (name: string) => `Dự án ${name}`,
      areaSubtitle: (rangeText: string) => `Diện tích ${rangeText}`,
      typeLabel: "Loại dự án",
      typeFilterAria: "Lọc theo loại dự án",
      allTypes: "Tất cả loại dự án",
      areaRangeLabel: "Khoảng diện tích",
      areaFilterAria: "Lọc theo khoảng diện tích",
      allAreas: "Tất cả diện tích",
      emptyFiltered: "Chưa có dự án phù hợp với bộ lọc đã chọn.",
      viewAllProjects: "Xem tất cả dự án",
      emptyLegacy: "Chưa có dự án trong mục này.",
      filterCta: "Lọc dự án theo loại & diện tích",
      kindProject: "Thi công",
      kindDesign: "Thiết kế",
      legacyProjectTitle: "Dự án thi công",
      legacyDesignTitle: "Dự án thiết kế",
      areaPrefix: "Diện tích:",
      readMore: "Xem thêm",
      viewProject: "Xem dự án",
      adjacentAria: "Dự án liền kề",
      prevProject: "← Dự án trước",
      nextProject: "Dự án tiếp →",
      views: (count: string) => `Lượt xem: ${count}`,
      updating: "Nội dung đang được cập nhật.",
    },
    posts: {
      news: "Tin tức",
      categoriesTitle: "Danh mục",
      allCategories: "Tất cả",
      emptyCategory: "Chưa có bài viết trong danh mục này.",
      adjacentAria: "Bài viết liền kề",
      prevPost: "← Bài trước",
      nextPost: "Bài tiếp →",
      views: (count: string) => `Lượt xem: ${count}`,
      updating: "Nội dung đang được cập nhật.",
    },
    downloads: {
      title: "Download",
      subtitle: "Tài liệu kỹ thuật, catalog và video hướng dẫn",
      tabsAria: "Danh mục tài liệu",
      all: "Tất cả",
      empty: "Chưa có tài liệu trong danh mục này.",
      downloadCount: (n: string) => `${n} lượt tải`,
      downloadBtn: "Tải xuống",
      noFile: "Chưa có file",
      errorFallback: "Không tải được tài liệu. Vui lòng thử lại.",
    },
    contact: {
      title: "Liên hệ",
      infoHeading: "Thông tin liên hệ",
      factoryAddress: "Địa chỉ nhà máy",
      salesOffice: "Văn phòng bán hàng",
      hotline: "Hotline",
      customerCare: "Chăm sóc khách hàng",
      email: "Email",
      workingHours: "Thời gian làm việc",
      mapTitle: "Bản đồ vị trí công ty",
      form: {
        fullName: "Họ và tên",
        fullNamePlaceholder: "Họ và tên",
        email: "Email",
        emailPlaceholder: "Email",
        phone: "Số điện thoại",
        phonePlaceholder: "Số điện thoại",
        company: "Công ty",
        companyPlaceholder: "Tên công ty",
        message: "Tin nhắn",
        messagePlaceholder: "Nhập nội dung tin nhắn của bạn...",
        submit: "Gửi tin nhắn",
        ok: "Cảm ơn Quý khách! Tin nhắn đã được gửi, chúng tôi sẽ liên hệ lại sớm.",
        errorFallback: "Gửi không thành công. Vui lòng thử lại.",
        reqName: "Vui lòng nhập họ và tên.",
        reqEmail: "Vui lòng nhập email.",
        badEmail: "Email không hợp lệ.",
        badPhone: "Số điện thoại không hợp lệ.",
        reqMessage: "Vui lòng nhập nội dung tin nhắn.",
        maxChars: (n: number) => `Tối đa ${n} ký tự.`,
      },
    },
    footer: {
      address: "Địa chỉ",
      customerCare: "CSKH",
      hotline: "Hotline",
      email: "Email",
      workingHours: "Thời gian làm việc",
      policies: "Chính sách và bảo mật",
      projectTypes: "Loại dự án",
      allProjects: "Tất cả dự án",
      contactUs: "Liên hệ với chúng tôi",
      mapTitle: "Bản đồ",
    },
    pagination: {
      aria: "Phân trang",
      prev: "← Trước",
      next: "Sau →",
    },
    carousel: {
      prev: "Trước",
      next: "Sau",
      bannerPrev: "Banner trước",
      bannerNext: "Banner sau",
      pauseTicker: "Tạm dừng chữ chạy",
      playTicker: "Tiếp tục chữ chạy",
      pauseSlides: "Tạm dừng tự chuyển dự án",
      playSlides: "Tiếp tục tự chuyển dự án",
    },
    video: {
      watchAria: (title: string) => `Xem video ${title}`,
      close: "Đóng",
      openProvider: (provider: string) => `Xem trên ${provider}`,
      externalAria: (title: string, provider: string) => `Xem video ${title} trên ${provider} (mở tab mới)`,
    },
    notFound: {
      metaTitle: "Không tìm thấy trang này",
      heading: "Không tìm thấy trang này",
      description: "Trang bạn tìm không tồn tại hoặc đã bị gỡ bỏ.",
      backHome: "Về trang chủ",
      viewProjects: "Xem dự án",
    },
  },
  en: {
    skipToContent: "Skip to main content",
    nav: {
      home: "Home",
      about: "About Us",
      projects: "Projects",
      construction: "Construction",
      design: "Design",
      news: "News",
      download: "Downloads",
      contact: "Contact",
      homeMobile: "Home",
      moreMobile: "More",
      mainAria: "Main navigation",
      mobileAria: "Mobile navigation",
      footerAria: "Footer navigation",
      openSearch: "Open search",
      closeMenu: "Close menu",
      closeSearch: "Close search",
    },
    theme: {
      groupAria: "Color theme",
      light: "Light",
      dark: "Dark",
    },
    lang: {
      groupAria: "Language selector",
      viLabel: "Chuyển sang tiếng Việt",
      enLabel: "Switch to English",
    },
    search: {
      ariaLabel: "Search for:",
      placeholder: "Search …",
      submitAria: "Search",
      breadcrumb: "Search",
      headingPrefix: "Search results for:",
      metaTitle: (q: string) => `Search results for “${q}”`,
      totalCount: (n: number) => `${n} result${n === 1 ? "" : "s"} found`,
      emptyTitle: "No matching results found.",
      emptyHintBefore: "Please try another keyword, or browse ",
      emptyHintLink: "all projects",
      emptyHintAfter: ".",
      typeProject: "Project",
      typePost: "Article",
      viewDetail: "View details",
      pageOf: (p: number, total: number) => `Page ${p}/${total}`,
    },
    home: {
      heroBadge: "Bar · Party · Beer Garden Spatial Design",
      heroHeadline: "Design & Construction Brand for Bars, Karaoke Venues, Pubs, Lounges, BarBeer, Sky Bars, Beer Gardens & Wedding Halls.",
      heroLead: "From 3D architectural concepts to turnkey interior buildout and synchronized stage lighting engineered for unforgettable nightlife.",
      marqueeAria: "Spatial design specialties",
      marqueeItems: [
        "BAR & NIGHTCLUB SPATIAL ARCHITECTURE",
        "MODERN BEER GARDEN & OPEN-AIR VENUES",
        "LOUNGE · PUB · EVENT & PARTY INTERIORS",
        "SYNCHRONIZED STAGE & BAR LIGHTING SYSTEMS",
        "TURNKEY 3D DESIGN TO OPENING NIGHT",
      ],
      projectsEyebrow: "Signature Portfolio",
      completedProjects: "Completed Projects",
      barGroupTitle: "Bar & Nightlife Spaces",
      barGroupSubtitle: "Bar · Sky Bar · Lounge · Pub · Karaoke — Immersive acoustics, kinetic lighting & signature counters",
      barGroupCta: "View Bar Projects",
      barGroupEmpty: "Our newest Bar & Nightlife builds are being curated. Browse all projects or request our full portfolio.",
      beerGardenGroupTitle: "Beer Garden & Party Venues",
      beerGardenGroupSubtitle: "Beer Garden · Bar Beer · Event Halls — High-energy open spaces built for crowds and celebrations",
      beerGardenGroupCta: "View Beer Garden Projects",
      beerGardenGroupEmpty: "Explore bespoke Beer Garden & event venue concepts with our hospitality architects.",
      exploreDesignCta: "Request Design Consultation",
      viewAll: "View All",
      learnMore: "Learn More",
      whyChooseUs: "Why Choose Us",
      partners: "Our Partners",
      testimonials: "What Our Clients Say",
      videos: "Raven Black Videos",
      consultationTitle: "Request a Consultation",
      consultationIntro: "Tell us about your venue, project scale and requirements. Our team will get in touch to discuss design and construction solutions tailored to your needs.",
      consultationSubmit: "Send Consultation Request",
    },
    lighting: {
      onLabel: "Bar Lights: On",
      offLabel: "Bar Lights: Off",
      enableAria: "Enable ambient bar lighting effects",
      pauseAria: "Pause ambient bar lighting effects",
    },
    about: {
      title: "About Us",
      servicesTitle: "Our Services",
      certificationsAria: "Certifications",
      contactCta: "Contact Us",
      journeyTitle: (brand: string) => `${brand} Journey`,
      updating: "Content is being updated.",
    },
    projects: {
      title: "Projects",
      titleWithType: (name: string) => `${name} Projects`,
      areaSubtitle: (rangeText: string) => `Area ${rangeText}`,
      typeLabel: "Project Type",
      typeFilterAria: "Filter by project type",
      allTypes: "All Project Types",
      areaRangeLabel: "Area Range",
      areaFilterAria: "Filter by area range",
      allAreas: "All Areas",
      emptyFiltered: "No projects match the selected filters.",
      viewAllProjects: "View all projects",
      emptyLegacy: "No projects in this section yet.",
      filterCta: "Filter projects by type & area",
      kindProject: "Construction",
      kindDesign: "Design",
      legacyProjectTitle: "Construction Projects",
      legacyDesignTitle: "Design Projects",
      areaPrefix: "Area:",
      readMore: "Read more",
      viewProject: "View project",
      adjacentAria: "Adjacent projects",
      prevProject: "← Previous project",
      nextProject: "Next project →",
      views: (count: string) => `Views: ${count}`,
      updating: "Content is being updated.",
    },
    posts: {
      news: "News",
      categoriesTitle: "Categories",
      allCategories: "All",
      emptyCategory: "No articles in this category yet.",
      adjacentAria: "Adjacent articles",
      prevPost: "← Previous article",
      nextPost: "Next article →",
      views: (count: string) => `Views: ${count}`,
      updating: "Content is being updated.",
    },
    downloads: {
      title: "Downloads",
      subtitle: "Technical documentation, catalogs, and tutorial videos",
      tabsAria: "Document categories",
      all: "All",
      empty: "No documents in this category yet.",
      downloadCount: (n: string) => `${n} downloads`,
      downloadBtn: "Download",
      noFile: "No file yet",
      errorFallback: "Unable to download this file. Please try again.",
    },
    contact: {
      title: "Contact",
      infoHeading: "Contact Information",
      factoryAddress: "Factory Address",
      salesOffice: "Sales Office",
      hotline: "Hotline",
      customerCare: "Customer Care",
      email: "Email",
      workingHours: "Working Hours",
      mapTitle: "Company location map",
      form: {
        fullName: "Full name",
        fullNamePlaceholder: "Full name",
        email: "Email",
        emailPlaceholder: "Email",
        phone: "Phone number",
        phonePlaceholder: "Phone number",
        company: "Company",
        companyPlaceholder: "Company name",
        message: "Message",
        messagePlaceholder: "Enter your message...",
        submit: "Send message",
        ok: "Thank you! Your message has been sent and we will get back to you shortly.",
        errorFallback: "Submission failed. Please try again.",
        reqName: "Please enter your full name.",
        reqEmail: "Please enter your email.",
        badEmail: "Invalid email address.",
        badPhone: "Invalid phone number.",
        reqMessage: "Please enter a message.",
        maxChars: (n: number) => `Maximum ${n} characters.`,
      },
    },
    footer: {
      address: "Address",
      customerCare: "Customer Care",
      hotline: "Hotline",
      email: "Email",
      workingHours: "Working Hours",
      policies: "Policies & Privacy",
      projectTypes: "Project Types",
      allProjects: "All Projects",
      contactUs: "Contact Us",
      mapTitle: "Map",
    },
    pagination: {
      aria: "Pagination",
      prev: "← Prev",
      next: "Next →",
    },
    carousel: {
      prev: "Previous",
      next: "Next",
      bannerPrev: "Previous banner",
      bannerNext: "Next banner",
      pauseTicker: "Pause running ticker",
      playTicker: "Resume running ticker",
      pauseSlides: "Pause automatic project slides",
      playSlides: "Resume automatic project slides",
    },
    video: {
      watchAria: (title: string) => `Watch video ${title}`,
      close: "Close",
      openProvider: (provider: string) => `Watch on ${provider}`,
      externalAria: (title: string, provider: string) => `Watch video ${title} on ${provider} (opens in a new tab)`,
    },
    notFound: {
      metaTitle: "Page not found",
      heading: "Page not found",
      description: "The page you are looking for does not exist or has been removed.",
      backHome: "Back to Home",
      viewProjects: "View Projects",
    },
  },
} as const;

export type SiteDictionary = (typeof DICTIONARIES)[Locale];

export function getDictionary(locale: Locale): SiteDictionary {
  return DICTIONARIES[locale];
}
