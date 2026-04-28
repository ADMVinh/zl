// src/state.ts
import { atom } from "jotai";
import { atomFamily, atomWithRefresh, atomWithReset, loadable } from "jotai/utils";
import {
  Article,
  AvailableTimeSlots,
  Booking,
  Department,
  DepartmentGroup,
  Doctor,
  Feedback,
  Inquiry,
  Invoice,
  Service,
  SymptomDescription,
  TimeSlot,
} from "./types";

// ==================== MOCK DATA ====================
import {
  mockGetArticles,
  mockGetAvailableTimeSlots,
  mockGetDepartmentGroups,
  mockGetDepartments,
  mockGetDoctors,
  mockGetFeedbackCategories,
  mockGetInvoices,
  mockGetSchedules,
  mockGetServices,
  mockGetSymptoms,
} from "./utils/mock";

// ==================== REAL API ====================
import {
  getArticles,
  getAvailableTimeSlots,
  getDepartmentGroups,
  getDepartments,
  getDoctors,
  getFeedbackCategories,
  getInvoices,
  getSchedules,
  getServices,
  getSymptoms,
} from "./utils/api";

import { getUserInfo } from "zmp-sdk";
import { toLowerCaseNonAccentVietnamese, wait } from "./utils/miscellaneous";
import { NotifiableError } from "./utils/errors";

// ==================== TOGGLE MOCK / REAL API ====================
// Đã set thành FALSE để BẮT BUỘC CHẠY API THẬT
const USE_MOCK_DATA = false;

// ==================== LISTINGS ====================

export const servicesState = atom<Promise<Service[]>>(
  USE_MOCK_DATA ? mockGetServices : getServices
);

export const doctorsState = atom<Promise<Doctor[]>>(
  USE_MOCK_DATA ? mockGetDoctors : getDoctors
);

export const articlesState = atom<Promise<Article[]>>(
  USE_MOCK_DATA ? mockGetArticles : getArticles
);

export const availableTimeSlotsState = atom<Promise<AvailableTimeSlots[]>>(
  USE_MOCK_DATA ? mockGetAvailableTimeSlots : getAvailableTimeSlots
);

export const departmentGroupsState = atom<Promise<DepartmentGroup[]>>(
  USE_MOCK_DATA ? mockGetDepartmentGroups : getDepartmentGroups
);

export const departmentsState = atom<Promise<Department[]>>(
  USE_MOCK_DATA ? mockGetDepartments : getDepartments
);

export const schedulesState = atom<Promise<Booking[]>>(
  USE_MOCK_DATA ? mockGetSchedules : getSchedules
);

export const invoicesState = atom<Promise<Invoice[]>>(
  USE_MOCK_DATA ? mockGetInvoices : getInvoices
);

export const symptomsState = atom<Promise<string[]>>(
  USE_MOCK_DATA ? mockGetSymptoms : getSymptoms
);

export const feedbackCategoriesState = atom<Promise<string[]>>(
  USE_MOCK_DATA ? mockGetFeedbackCategories : getFeedbackCategories
);

// ==================== DETAILS ====================

export const serviceByIdState = atomFamily((id: number) =>
  atom(async (get) => {
    const services = await get(servicesState);
    return services.find((s) => s.id === id);
  })
);

export const departmentByIdState = atomFamily((id: number) =>
  atom(async (get) => {
    const departments = await get(departmentsState);
    return departments.find((d) => d.id === id);
  })
);

export const scheduleByIdState = atomFamily((id: number) =>
  atom(async (get) => {
    const schedules = await get(schedulesState);
    return schedules.find((s) => s.id === id);
  })
);

export const newsByIdState = atomFamily((id: number) =>
  atom(async (get) => {
    const articles = await get(articlesState);
    return articles.find((n) => n.id === id);
  })
);

// ==================== DERIVED ====================

export const departmentHierarchyState = atom(async (get) => {
  const [groups, deps] = await Promise.all([
    get(departmentGroupsState),
    get(departmentsState),
  ]);

  return groups.map((group) => ({
    ...group,
    subDepartments: deps.filter((dep) => dep.groupId === group.id),
  }));
});

export const searchResultState = atomFamily((keyword: string) =>
  loadable(
    atom(async (get) => {
      await wait(1500);
      const [doctors, departments, news] = await Promise.all([
        get(doctorsState),
        get(departmentsState),
        get(articlesState),
      ]);
      const q = toLowerCaseNonAccentVietnamese(keyword);
      return {
        doctors: doctors.filter(
          (d) =>
            toLowerCaseNonAccentVietnamese(d.name).includes(q) ||
            toLowerCaseNonAccentVietnamese(d.specialties).includes(q)
        ),
        departments: departments.filter((d) =>
          toLowerCaseNonAccentVietnamese(d.name).includes(q)
        ),
        news: news.filter(
          (n) =>
            toLowerCaseNonAccentVietnamese(n.title).includes(q) ||
            toLowerCaseNonAccentVietnamese(n.category).includes(q)
        ),
      };
    })
  )
);

// ==================== USER ====================

export const userState = atomWithRefresh(() => {
  return getUserInfo({ avatarType: "normal" }).catch(() => {
    throw new NotifiableError("Vui lòng cho phép truy cập tên và ảnh đại diện!");
  });
});

// ==================== FORMS ====================

export const symptomFormState = atomWithReset<SymptomDescription>({
  symptoms: [],
  description: "",
  images: [],
});

export const bookingFormState = atomWithReset<{
  slot?: TimeSlot;
  doctor?: Doctor;
  department?: Department;
  symptoms: string[];
  description: string;
  images: string[];
}>({
  symptoms: [],
  description: "",
  images: [],
});

export const askFormState = atomWithReset<Inquiry>({
  symptoms: [],
  description: "",
  images: [],
});

export const feedbackFormState = atomWithReset<Feedback>({
  title: "",
  description: "",
  images: [],
  category: "",
});

export const customTitleState = atom("");