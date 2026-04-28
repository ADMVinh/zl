import type {
  Doctor,
  Service,
  Department,
  DepartmentGroup,
  AvailableTimeSlots,
  Article,
  Booking,
  Invoice,
  Inquiry,
  Feedback,
  SymptomDescription,
} from "@/types";
import { generateRealTimeSlots } from "./format";

// ==================== CONFIG ====================
const HOSPITAL_BASE = "http://apispa.benhvienthanhphovinh.vn/api";
const IMAGE_BASE_URL = "http://benhvienthanhphovinh.vn";
const CMS_BASE_URL = "http://cms.benhvienthanhphovinh.vn";
const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1559839734-2b71f1e3c770?q=80&w=500";
const DOCTOR_FALLBACK_IMAGE = "https://via.placeholder.com/300x300?text=Bac+Si";
const DEFAULT_TIMEOUT = 10000;

const isDev = import.meta.env.DEV;

// ==================== CORE HELPERS ====================

/**
 * Decode HTML entities (vd: &aacute; → á, &ocirc; → ô)
 */
const decodeHtmlEntities = (str: string): string => {
  if (!str) return str;
  try {
    const textarea = document.createElement("textarea");
    textarea.innerHTML = str;
    return textarea.value;
  } catch {
    return str
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/&nbsp;/g, " ");
  }
};

/**
 * FIX: Parse ngày dạng dd/MM/yyyy — API trả về kiểu này
 * new Date("09/04/2026") bị JS hiểu thành tháng 9 ngày 4 (en-US) → SAI
 */
const parseViDate = (dateStr: string): string => {
  if (!dateStr) return "Mới cập nhật";
  try {
    // Định dạng dd/MM/yyyy
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
      const [day, month, year] = dateStr.split("/");
      const dateObj = new Date(Number(year), Number(month) - 1, Number(day));
      if (!isNaN(dateObj.getTime())) {
        return dateObj.toLocaleDateString("vi-VN");
      }
    }
    // Định dạng ISO: 2026-04-08T00:00:00
    const dateObj = new Date(dateStr);
    if (!isNaN(dateObj.getTime())) {
      return dateObj.toLocaleDateString("vi-VN");
    }
    // .NET /Date(ms)/
    if (dateStr.includes("/Date(")) {
      const ms = parseInt(dateStr.match(/\d+/)?.[0] || "0", 10);
      const d = new Date(ms);
      if (!isNaN(d.getTime())) return d.toLocaleDateString("vi-VN");
    }
  } catch (e) {
    if (isDev) console.warn("Lỗi parse ngày:", dateStr);
  }
  return "Mới cập nhật";
};


// const fixImageUrl = (rawUrl: string): string => {
//   if (!rawUrl) return "";
//   let fixed = rawUrl.replace(/\\/g, "/");
//   if (fixed.startsWith("http")) return fixed;
//   const cleanBase = CMS_BASE_URL.replace(/\/$/, "");
//   const cleanPath = fixed.startsWith("/") ? fixed : `/${fixed}`;
//   return `${cleanBase}${cleanPath}`;
// };
const fixImageUrl = (rawUrl: string): string => {
  if (!rawUrl) return "";

  let fixed = rawUrl.trim().replace(/\\/g, "/");
  if (fixed.startsWith("http://") || fixed.startsWith("https://")) {
    return fixed;
  }
  if (fixed.startsWith("/")) {
    return `${CMS_BASE_URL}${fixed}`;
  }
  return `${CMS_BASE_URL}/${fixed}`;
};


// const resolveImageUrl = (imagePath?: string, fallback: string = FALLBACK_IMAGE): string => {
//   if (!imagePath || imagePath.trim() === "") return fallback;
//   if (imagePath.startsWith("data:")) return imagePath;
//   const fixed = fixImageUrl(imagePath);
//   if (!fixed) return fallback;
//   const validExt = /\.(jpg|jpeg|png|gif|webp|svg)(\?.*)?$/i.test(fixed);
//   return validExt ? fixed : fallback;
// };
const resolveImageUrl = (
  imagePath?: string,
  fallback: string = FALLBACK_IMAGE
): string => {
  if (!imagePath || imagePath.trim() === "") return fallback;

  const fixed = fixImageUrl(imagePath);
  if (
    fixed.startsWith("data:") ||
    fixed.startsWith("http://") ||
    fixed.startsWith("https://")
  ) {
    return fixed;
  }

  return fallback;
};

const buildUrl = (endpoint: string, params?: Record<string, any>): string => {
  const url = endpoint.startsWith("http")
    ? new URL(endpoint)
    : new URL(`${HOSPITAL_BASE}${endpoint}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.append(key, String(value));
      }
    });
  }
  return url.toString();
};

/**
 * Hàm fetch có tích hợp Timeout & Retry Mechanism
 */
const fetchWithRetry = async (
  url: string,
  options: RequestInit = {},
  retries: number = 2,
  backoff: number = 1000
): Promise<Response> => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT);

  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(timeoutId);
    if (!response.ok && response.status >= 500 && retries > 0) {
      if (isDev) console.warn(`[API 5xx] Thử lại ${url} sau ${backoff}ms... (${retries} lượt)`);
      await new Promise((res) => setTimeout(res, backoff));
      return fetchWithRetry(url, options, retries - 1, backoff * 2);
    }
    return response;
  } catch (error: any) {
    clearTimeout(timeoutId);
    const isTimeoutOrNetworkError =
      error.name === "AbortError" || error.message.includes("Network");
    if (isTimeoutOrNetworkError && retries > 0) {
      if (isDev) console.warn(`[API Network/Timeout] Thử lại ${url}...`);
      await new Promise((res) => setTimeout(res, backoff));
      return fetchWithRetry(url, options, retries - 1, backoff * 2);
    }
    throw error;
  }
};

/**
 * Helper lấy text từ thẻ XML theo tên thẻ
 */
const getXmlText = (element: Element, tagName: string): string => {
  return element.getElementsByTagName(tagName)[0]?.textContent?.trim() || "";
};

/**
 * FIX CHÍNH: Helper GET — tự động detect XML hoặc JSON
 * Trước đây gọi response.json() trực tiếp → crash khi API trả XML
 */
const apiGet = async <T>(endpoint: string, params?: Record<string, any>): Promise<T> => {
  const url = buildUrl(endpoint, params);
  const response = await fetchWithRetry(url, {
    method: "GET",
    headers: { "Accept": "application/xml, text/xml, */*" }, // Ưu tiên XML
  });

  if (!response.ok) throw new Error(`[GET] HTTP Error ${response.status} at ${url}`);

  const text = await response.text();
  const trimmedText = text.trim();

  // Kiểm tra nếu là XML thuần (bắt đầu bằng dấu <)
  if (trimmedText.startsWith("<")) {
    return trimmedText as unknown as T;
  }

  // Fallback nếu có JSON (phòng hờ sau này API thay đổi)
  try {
    return JSON.parse(trimmedText) as T;
  } catch {
    return trimmedText as unknown as T;
  }
};

/**
 * Helper cho POST
 */
const apiPost = async <T>(endpoint: string, body: any): Promise<T> => {
  const url = buildUrl(endpoint);
  const response = await fetchWithRetry(url, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`[POST] HTTP Error ${response.status} at ${url}`);
  return response.json();
};

// ==================== DOCTORS ====================
interface RawDoctorItem {
  UserId?: string | number;
  Name?: string;
  Degrees?: string;
  Speciality?: string;
  Image?: string;
}

export const getDoctors = async (): Promise<Doctor[]> => {
  try {
    const raw = await apiGet<any>(
      "/DoctorProfile/GetPaging",
      { pageIndex: 1, numberInPage: 50, departmentId: 0, searchText: "" }
    );

    // XML response
    if (typeof raw === "string") {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(raw, "text/xml");
      const items = Array.from(xmlDoc.getElementsByTagName("DoctorProfileViewModel"));

      return items.map((item) => {
        const image = getXmlText(item, "Image");
        return {
          id: Number(getXmlText(item, "UserId")) || Math.random(),
          name: getXmlText(item, "Name") || "Bác sĩ",
          title: getXmlText(item, "Degrees") || "Bác sĩ",
          languages: "Tiếng Việt",
          specialties: getXmlText(item, "Speciality") || "",
          image: image ? `data:image/jpeg;base64,${image}` : DOCTOR_FALLBACK_IMAGE,
          isAvailable: true,
        };
      });
    }

    // JSON response
    if (typeof raw === "object" && raw.lstDoctorProfileViewModel) {
      return (raw.lstDoctorProfileViewModel as RawDoctorItem[]).map((item) => ({
        id: item.UserId ? Number(item.UserId) : Math.random(),
        name: item.Name || "Bác sĩ",
        title: item.Degrees || "Bác sĩ",
        languages: "Tiếng Việt",
        specialties: item.Speciality || "",
        image: item.Image ? `data:image/jpeg;base64,${item.Image}` : DOCTOR_FALLBACK_IMAGE,
        isAvailable: true,
      }));
    }
    return [];
  } catch (error) {
    if (isDev) console.error("❌ getDoctors error:", error);
    return [];
  }
};

// ==================== DEPARTMENTS ====================
export const getDepartments = async (): Promise<Department[]> => {
  try {
    const raw = await apiGet<any>(
      "/SPAPost/GetPaging",
      { languageCode: "vi", pageIndex: 1, numberInPage: 50, priority: 1, categoryId: 3 }
    );

    // XML response
    if (typeof raw === "string") {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(raw, "text/xml");
      const items = Array.from(xmlDoc.getElementsByTagName("PostListViewModel"));
      return items.map((item) => {
        const title = decodeHtmlEntities(
          getXmlText(item, "TitleTran") || getXmlText(item, "Title")
        );
        const description = decodeHtmlEntities(
          getXmlText(item, "Detail").replace(/<[^>]*>/g, "").trim()
        );
        return {
          id: Number(getXmlText(item, "Id")) || Math.random(),
          name: title.replace("KHOA ", "").trim(),
          description: description || "Thông tin đang cập nhật",
          shortDescription: description ? description.slice(0, 80) + "..." : "Khám và điều trị...",
          groupId: 1,
          image: resolveImageUrl(getXmlText(item, "Image"), FALLBACK_IMAGE),
        };
      });
    }

    // JSON response
    return (raw.lstPostViewModel || []).map((item: any) => ({
      id: item.Id,
      name: decodeHtmlEntities(item.Title.replace("KHOA ", "").trim()),
      description: item.Description ? decodeHtmlEntities(item.Description) : "Thông tin đang cập nhật",
      shortDescription: item.Description
        ? decodeHtmlEntities(item.Description.replace(/<[^>]*>/g, "").trim().slice(0, 80)) + "..."
        : "Khám và điều trị...",
      groupId: 1,
      image: resolveImageUrl(item.Image, FALLBACK_IMAGE),
    }));
  } catch (error) {
    if (isDev) console.error("❌ getDepartments error:", error);
    return [];
  }
};

export const getDepartmentGroups = () =>
  apiGet<DepartmentGroup[]>("/department-groups").catch(() => []);

// ==================== ARTICLES ====================
const extractImageFromHtml = (html: string): string | undefined => {
  if (!html) return undefined;

  const match = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return match ? match[1] : undefined;
};

// Hàm phụ trợ để xử lý dữ liệu chung cho cả XML và JSON (Tránh lặp code)
const parseArticlesResponse = (raw: any, defaultCategory: string): Article[] => {
  // ================= XML =================
  if (typeof raw === "string") {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(raw, "text/xml");
    const items = Array.from(xmlDoc.getElementsByTagName("PostListViewModel"));

    return items.map((item) => {
      const title = decodeHtmlEntities(
        getXmlText(item, "TitleTran") || getXmlText(item, "Title") || "Tin tức bệnh viện"
      );

      const detail = getXmlText(item, "Detail");

      const rawDesc =
        getXmlText(item, "DescriptionTrans") ||
        getXmlText(item, "Description") ||
        detail.replace(/<[^>]*>/g, "").trim();

      // 🔥 FIX: lấy ảnh theo nhiều nguồn
      let image =
        getXmlText(item, "Image") ||
        getXmlText(item, "ImageUrl") ||
        extractImageFromHtml(detail || "") ||
        "";

      image = resolveImageUrl(image, FALLBACK_IMAGE);

      const createdDate =
        getXmlText(item, "CreatedDate") ||
        getXmlText(item, "PublishDate");

      return {
        id: Number(getXmlText(item, "Id")) || Math.random(),
        title,
        description: rawDesc
          ? decodeHtmlEntities(rawDesc.slice(0, 150)) + "..."
          : "Đang cập nhật nội dung...",
        category: decodeHtmlEntities(
          getXmlText(item, "CategoryName") || defaultCategory
        ),
        timeAgo: parseViDate(createdDate),
        image,
        content: detail,
        link: getXmlText(item, "Permalink")
          ? `${CMS_BASE_URL}${getXmlText(item, "Permalink")}`
          : "#",
      };
    });
  }

  // ================= JSON =================
  const jsonItems: any[] =
    raw?.lstPostViewModel ??
    raw?.ListData ??
    Object.values(raw || {}).find((v) => Array.isArray(v)) ??
    [];

  return jsonItems.map((item: any) => {
    const detail = item.Detail || "";

    const rawDesc =
      item.DescriptionTrans ||
      item.Description ||
      item.Summary ||
      item.ShortDescription ||
      (detail ? detail.replace(/<[^>]*>/g, "").trim() : "");

    // 🔥 FIX: fallback nhiều tầng
    let image =
      item.Image ||
      item.ImageUrl ||
      item.Avatar ||
      extractImageFromHtml(detail) ||
      "";

    image = resolveImageUrl(image, FALLBACK_IMAGE);

    return {
      id: item.Id || Math.random(),
      title: decodeHtmlEntities(
        (item.TitleTran || item.Title || "Tin tức bệnh viện").trim()
      ),
      description: rawDesc
        ? decodeHtmlEntities(rawDesc.slice(0, 150)) + "..."
        : "Đang cập nhật nội dung...",
      category: item.CategoryName
        ? decodeHtmlEntities(item.CategoryName)
        : defaultCategory,
      timeAgo: parseViDate(item.CreatedDate || item.PublishDate),
      image,
      content: detail,
      link: item.Permalink
        ? `${CMS_BASE_URL}${item.Permalink}`
        : "#",
    };
  });
};

export const getArticles = async (): Promise<Article[]> => {
  try {
    const [rawMedicalNews, rawHospitalActivities, charitycorner] = await Promise.all([
      apiGet<any>("/SPAPost/GetPaging", { languageCode: "vi", pageIndex: 1, numberInPage: 10, priority: 1, categoryId: 8 }),
      apiGet<any>("/SPAPost/GetPaging", { languageCode: "vi", pageIndex: 1, numberInPage: 10, priority: 1, categoryId: 9 }),
      apiGet<any>("/SPAPost/GetPaging", { languageCode: "vi", pageIndex: 1, numberInPage: 10, priority: 1, categoryId: 10 }) // Góc từ thiện (categoryId=10)
    ]);

    // Parse dữ liệu
    const medicalNews = parseArticlesResponse(rawMedicalNews, "Tin tức y khoa");
    const hospitalActivities = parseArticlesResponse(rawHospitalActivities, "Hoạt động bệnh viện");
    const charityCorner = parseArticlesResponse(charitycorner, "Góc từ thiện");



    // Gộp chung 2 mảng lại với nhau để hiển thị lên UI
    const combinedArticles = [...medicalNews, ...hospitalActivities, ...charityCorner];

    // (Tùy chọn) Có thể sắp xếp lại theo ID hoặc ngày tháng nếu muốn trộn lẫn bài viết
    // Hiện tại đang để "Tin tức y khoa" hiện lên trước
    return combinedArticles;

  } catch (error) {
    if (isDev) console.error("❌ getArticles error:", error);
    return [];
  }
};

// ==================== OTHER GET APIS ====================
export const getAvailableTimeSlots = async (): Promise<AvailableTimeSlots[]> => {
  return generateRealTimeSlots();
};

let mockDataCache: any = null;
const getMockData = async () => {
  if (!mockDataCache) mockDataCache = await import("./mock");
  return mockDataCache;
};

export const getSchedules = () =>
  apiGet<Booking[]>("/schedules").catch(async () => {
    const { mockGetSchedules } = await getMockData();
    return mockGetSchedules();
  });

export const getServices = () =>
  apiGet<Service[]>("/services").catch(async () => {
    const { mockGetServices } = await getMockData();
    return mockGetServices();
  });

export const getInvoices = () =>
  apiGet<Invoice[]>("/invoices").catch(async () => {
    const { mockGetInvoices } = await getMockData();
    return mockGetInvoices();
  });

export const getSymptoms = () =>
  apiGet<string[]>("/symptoms").catch(async () => {
    const { mockGetSymptoms } = await getMockData();
    return mockGetSymptoms();
  });

export const getFeedbackCategories = () =>
  apiGet<string[]>("/feedback-categories").catch(async () => {
    const { mockGetFeedbackCategories } = await getMockData();
    return mockGetFeedbackCategories();
  });

// ==================== POST APIS ====================
interface BookingPayload {
  slot?: unknown;
  doctor?: Doctor;
  department?: Department;
  symptoms: string[];
  description: string;
  images: string[];
}

export const postBooking = (data: BookingPayload) =>
  apiPost<unknown>("/bookings", data);
export const postInquiry = (data: Inquiry) => apiPost<unknown>("/inquiries", data);
export const postFeedback = (data: Feedback) => apiPost<unknown>("/feedback", data);
export const postSymptomInquiry = (data: SymptomDescription) =>
  apiPost<unknown>("/symptom-inquiry", data);