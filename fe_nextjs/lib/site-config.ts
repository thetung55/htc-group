// Fixed site content (Q-027: not editable in the admin). Source: the public pages surveyed on 2026-12-06
// (reverse-engineering/t-design: data-export/raw/html/home.html, raw/browser-observations). Review before go-live.

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const company = {
  name: "Công Ty TNHH Thiết Bị và Công Nghệ HTC Group",
  shortName: "HTC Group",
  brand: "HTC Light",
  address: "Số 9, Ngõ 45 Bùi Huy Bích, Phường Hoàng Mai, Thành Phố Hà Nội",
  salesOffice: "N3 Nguyễn Công Trứ Q . Hai Bà Trưng tp Hà Nội",
  customerCare: { phone: "0981828286", contact: "Mr .Trường" },
  hotline: { phone: "0834397997", contact: "Mr. Xuân" },
  email: "congtyhtcgroup@gmail.com",
  workingHours: "Sáng từ 8h-11h và chiều từ 14h-16h các ngày trong tuần trừ T7,CN.",
  mapEmbedUrl:
    "https://maps.google.com/maps?q=S%E1%BB%91%209%2C%20Ng%C3%B5%2045%20B%C3%B9i%20Huy%20B%C3%ADch%2C%20Ph%C6%B0%E1%BB%9Dng%20Ho%C3%A0ng%20Mai%2C%20Th%C3%A0nh%20Ph%E1%BB%91%20H%C3%A0%20N%E1%BB%99i&t=m&z=10&output=embed&iwloc=near",
  facebookUrl: "https://www.facebook.com/thietkequanruou",
  zaloUrl: "https://zalo.me/0834397997",
  copyright: "Copyright © 2024 Htc-light.vn",
};

/**
 * Brand images. The logo was not part of the data export and the original site now answers 403 to downloads,
 * so it is null until the file is provided: put it in /public/brand/ and set the path here.
 */
export const brandAssets = {
  logo: null as string | null,
};

export interface NavItem {
  label: string;
  href: string;
  children?: NavItem[];
}

const productMenu: NavItem[] = [
  { label: "Effect Light", href: "/danh-muc-san-pham/effect-light/" },
  { label: "Laser Light", href: "/danh-muc-san-pham/laser-light/" },
  { label: "Moving Head Light", href: "/danh-muc-san-pham/moving-head-light/" },
  { label: "KTV", href: "/danh-muc-san-pham/ktv/" },
];

export const mainNav: NavItem[] = [
  { label: "Trang chủ", href: "/" },
  { label: "Về chúng tôi", href: "/ve-chung-toi/" },
  { label: "Sản phẩm", href: "/san-pham/", children: productMenu },
  { label: "Thi công", href: "/category/du-an/" },
  { label: "Thiết kế", href: "/category/du-an-thiet-ke/" },
  { label: "Tin tức", href: "/category/tin-tuc/" },
  { label: "Download", href: "/download/" },
  { label: "Liên hệ", href: "/lien-he/" },
];

export const footerPolicyLinks: NavItem[] = [
  { label: "Hướng dẫn mua hàng", href: "/huong-dan-mua-hang/" },
  { label: "Chính sách hoàn tiền", href: "/chinh-sach-hoan-tien/" },
  { label: "Chính sách vận chuyển hàng", href: "/chinh-sach-van-chuyen-hang/" },
  { label: "Chính sách mua hàng", href: "/chinh-sach-mua-hang/" },
  { label: "Chính sách bảo mật", href: "/chinh-sach-bao-mat/" },
];

export const footerProductLinks: NavItem[] = [
  { label: "Effect Light", href: "/danh-muc-san-pham/effect-light/" },
  { label: "KTV", href: "/danh-muc-san-pham/ktv/" },
  { label: "Moving Head Light", href: "/danh-muc-san-pham/moving-head-light/" },
  { label: "Moving Head Wash Light", href: "/danh-muc-san-pham/moving-head-wash-light/" },
];

/** Post categories shown as a card grid ("Xem dự án"); the others use the list + sidebar layout. */
export const projectCategorySlugs = ["du-an", "du-an-thiet-ke"];

/** Post categories hidden from the public sidebar (WordPress leftovers). */
export const hiddenPostCategorySlugs = ["uncategorized"];

export const homeContent = {
  aboutTitle: "Về HTC Light",
  aboutParagraphs: [
    "Công Ty TNHH Thiết Bị và Công Nghệ HTC Group là một doanh nghiệp công nghệ cao, chuyên thiết kế, phát triển, sản xuất, kinh doanh và dịch vụ các thiết bị chiếu sáng sân khấu chuyên nghiệp.",
    "Ngay từ khi thành lập công ty, HTC Light đã luôn nhấn mạnh vào việc nghiên cứu và đổi mới độc lập với đội ngũ kỹ sư lập trình, điện tử và cơ khí của riêng mình.",
  ],
  aboutStats: [
    { value: "30+", label: "Patents" },
    { value: "70+", label: "Công ty hợp tác sự" },
  ],
  whyChooseUs: [
    {
      title: "TƯ VẤN GIẢI PHÁP PHÙ HỢP",
      text: "Với kinh nghiệm thực hiện hơn 2000 dự án Ánh Sáng chúng tôi luôn bán hàng bằng cái “TÂM”. Khách hàng sẽ được tư vấn giải pháp Ánh Sáng phù hợp với nhu cầu.",
    },
    {
      title: "SẢN PHẨM CHÍNH HÃNG CÓ CO, CQ",
      text: "Các sản phẩm chúng tôi cung cấp cho khách hàng đều được kiểm tra, kiểm duyệt nguồn gốc xuất xứ rõ ràng, có đầy đủ chứng chỉ nhập khẩu CO CQ từ các cơ quan chức năng.",
    },
    {
      title: "GIẢI QUYẾT NỖI LO VỀ SẢN PHẨM",
      text: "Tại đây chúng tôi mang đến cho bạn chính sách “VÀNG”, Bảo hành lên tới 36 tháng – Điều mà không đơn vị nào có thể tự tin về chất lượng sản phẩm như vậy!",
    },
    {
      title: "HỖ TRỢ KỸ THUẬT 24/7",
      text: "Luôn đồng hành cùng khách hàng – Lời hứa thương hiệu và sự tận tâm của chúng tôi đối với khách hàng. CAM KẾT bảo hành sản phẩm trong 24h, hỗ trợ kỹ thuật trọn đời.",
    },
  ],
  // Values from PAGE-001 (EV-0101). Source/update process still open (Q-008).
  stats: [
    { value: 4, label: "NĂM KINH NGHIỆM" },
    { value: 2125, label: "KHÁCH HÀNG" },
    { value: 850, label: "DỰ ÁN" },
    { value: 42, label: "ĐỐI TÁC" },
  ],
};

export const aboutContent = {
  intro: homeContent.aboutParagraphs,
  services: [
    {
      title: "Đội ngũ kỹ thuật chuyên nghiệp",
      text: "Khái niệm R&D của chúng tôi là tập trung vào việc phát triển các sản phẩm đặc trưng, có giá trị và sáng tạo để đảm bảo chất lượng cao và tính ổn định của sản phẩm.",
    },
    {
      title: "Giá cả hợp lý",
      text: "Lựa chọn nghiêm ngặt nhà cung cấp và kiểm tra nguyên liệu, quản lý sản xuất tiên tiến là sự đảm bảo giá tốt nhất cho khách hàng của chúng tôi.",
    },
    {
      title: "Dịch vụ hiệu quả cao",
      text: "Đội ngũ bán hàng và dịch vụ hiệu quả cao có thể cung cấp cho bạn dịch vụ nhanh chóng và chính xác trước và sau khi bán hàng.",
    },
  ],
  certifications: ["ISO", "RoHS", "CE", "FC", "BIS"],
  // Only the first milestone's text was captured in the survey; the other three are still to be provided.
  timeline: [
    {
      label: "Doanh nghiệp thành lập",
      text: "HTC Light, được thành lập vào năm 2016, là một doanh nghiệp công nghệ cao, chuyên thiết kế, phát triển, sản xuất, kinh doanh và dịch vụ các thiết bị chiếu sáng sân khấu chuyên nghiệp.",
    },
    { label: "Tầm nhìn doanh nghiệp", text: null as string | null },
    { label: "Sứ mệnh doanh nghiệp", text: null as string | null },
    { label: "Tuyên bố doanh nghiệp", text: null as string | null },
  ],
};

export const contactIntro =
  "Chúng tôi rất mong được hợp tác với Quý khách hàng và cung cấp những sản phẩm, dịch vụ chất lượng cho buổi trình diễn tuyệt vời của Quý khách";
