import { Department, AvailableTimeSlots } from "@/types";
import TeddyNH from "@/static/doctors/teddynh.png";
import DinhLD from "@/static/doctors/dinhld.png";
import XungTD from "@/static/doctors/xungtd.png";
import TranHT from "@/static/doctors/tranht.png";
import WilsonJ from "@/static/doctors/wilsonj.png";
import HiddlestonT from "@/static/doctors/hiddlestont.png";
import ViDN from "@/static/doctors/vidn.png";
import exploreKidHeight from "@/static/explore/explore-kid-height.png";
import exploreBeach from "@/static/explore/explore-beach.png";
import exploreScientist from "@/static/explore/explore-scientist.png";
import exploreRoom from "@/static/explore/explore-room.png";
import exploreDishes from "@/static/explore/explore-dishes.png";
import exploreOmega3 from "@/static/explore/explore-omega-3.png";
import newsThumbnail from "@/static/news.png";

export async function mockGetSymptoms() {
  return [
    "Chậm kinh",
    "Ốm nghén, buồn nôn",
    "Đau bụng dưới",
    "Ra máu âm đạo",
    "Khí hư bất thường",
    "Đau lưng thai kỳ",
    "Thai máy yếu",
    "Căng tức ngực",
    "Ngứa vùng kín",
    "Rối loạn kinh nguyệt",
  ];
}

export async function mockGetAvailableTimeSlots() {
  const START_HOUR = 8;
  const END_HOUR = 21;

  const slots: AvailableTimeSlots[] = [];
  const today = new Date();

  const generateSlots = (date: Date) => {
    const slots: AvailableTimeSlots["slots"][number][] = [];
    const currentDate = new Date();
    const isToday = date.toDateString() === currentDate.toDateString();
    const startHour = isToday
      ? Math.max(START_HOUR, new Date().getHours() + 1)
      : START_HOUR; // Start from 8 AM if not today

    for (let hour = startHour; hour < END_HOUR; hour++) {
      // Full hour slot
      slots.push({
        hour,
        isAvailable: Math.random() > 0.3,
      });

      // Half hour slot
      slots.push({
        hour,
        half: true,
        isAvailable: Math.random() > 0.3,
      });
    }

    return slots;
  };

  for (let i = 0; i < 7; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);

    slots.push({
      date,
      slots: generateSlots(date),
    });
  }

  return slots;
}

export async function mockGetDoctors() {
  return [
    {
      id: 1,
      name: "Nguyễn Nhất Vĩ",
      title: "Phó Trưởng Khoa",
      languages: "Tiếng Việt, English",
      specialties: "Sản khoa, Chẩn đoán trước sinh, Siêu âm thai 4D",
      image: ViDN,
      isAvailable: Math.random() > 0.3,
    },
    {
      id: 2,
      name: "Lê Đa Đình",
      title: "Trưởng Khoa",
      languages: "Tiếng Việt, English, 한국어",
      specialties: "Phụ khoa, Phẫu thuật nội soi phụ khoa",
      image: DinhLD,
      isAvailable: Math.random() > 0.3,
    },
    {
      id: 3,
      name: "Hoàng Đình Xưng",
      title: "Trưởng Khoa",
      languages: "Tiếng Việt, English",
      specialties: "Hỗ trợ sinh sản (IVF), Điều trị hiếm muộn",
      image: XungTD,
      isAvailable: Math.random() > 0.3,
    },
    {
      id: 4,
      name: "Lê Thảo Nhi",
      title: "Trưởng Khoa",
      languages: "Tiếng Việt, English, 한국어",
      specialties: "Sản bệnh lý, Tiểu đường thai kỳ",
      image: TranHT,
      isAvailable: Math.random() > 0.3,
    },
    {
      id: 5,
      name: "John Wilson",
      title: "MD",
      languages: "Tiếng Việt, English",
      specialties: "Sản phụ khoa quốc tế, Kế hoạch hóa gia đình",
      image: WilsonJ,
      isAvailable: Math.random() > 0.3,
    },
    {
      id: 6,
      name: "Tom Hiddleston",
      title: "MD",
      languages: "Tiếng Việt, English, 한국어",
      specialties: "Chăm sóc sơ sinh, Nhi khoa",
      image: HiddlestonT,
      isAvailable: Math.random() > 0.3,
    },
    {
      id: 7,
      name: "TeddyNH",
      title: "Trưởng Khoa",
      languages: "Tiếng Việt, English, 한국어",
      specialties: "Sàn chậu, Thẩm mỹ phụ khoa",
      image: TeddyNH,
      isAvailable: Math.random() > 0.3,
    },
  ];
}

export async function mockGetServices() {
  const [d1, d2] = await mockGetDepartments();

  return [
    {
      id: 1,
      name: "Khám thai định kỳ & Siêu âm 4D",
      description: mockDescription(exploreDishes),
      image: exploreDishes,
      price: 500000,
      department: d1,
    },
    {
      id: 2,
      name: "Tầm soát ung thư cổ tử cung (Pap/HPV)",
      description: mockDescription(exploreKidHeight),
      image: exploreKidHeight,
      price: 800000,
      department: d2,
    },
    {
      id: 3,
      name: "Khám hiếm muộn - Tư vấn IVF",
      description: mockDescription(exploreOmega3),
      image: exploreOmega3,
      price: 1500000,
      department: d2,
    },
  ];
}

export async function mockGetSchedules() {
  const [d1, d2, d3] = await mockGetDoctors();
  const [de1, de2, de3] = await mockGetDepartments();
  return [
    {
      id: 1,
      status: "Ngày mai",
      patientName: "Mẹ Bầu Anna",
      schedule: {
        date: new Date("2025-05-14T09:00:00"),
        time: {
          hour: 9,
          half: true,
        },
      },
      doctor: d1,
      department: de1,
    },
    {
      id: 2,
      status: "Hoàn thành",
      patientName: "Mẹ Bầu Anna",
      schedule: {
        date: new Date("2025-05-14T09:00:00"),
        time: {
          hour: 9,
          half: false,
        },
      },
      doctor: d2,
      department: de2,
    },
    {
      id: 3,
      status: "Hoàn thành",
      patientName: "Trần Thị Mai",
      schedule: {
        date: new Date("2025-05-14T09:00:00"),
        time: {
          hour: 13,
          half: true,
        },
      },
      doctor: d3,
      department: de3,
    },
  ];
}

export async function mockGetInvoices() {
  const [b1, b2] = await mockGetSchedules();
  return [
    {
      id: 1,
      booking: b1,
    },
    {
      id: 2,
      booking: b2,
    },
  ];
}

export async function mockGetDepartmentGroups() {
  const groups = [
    "Khoa Khám Thai",
    "Khoa Phụ Khoa",
    "Khoa Sanh",
    "Hỗ Trợ Sinh Sản (IVF)",
    "Chẩn Đoán Trước Sinh",
    "Kế Hoạch Hóa Gia Đình",
    "Sơ Sinh",
    "Sàn Chậu & Thẩm Mỹ Phụ Khoa",
    "Dinh Dưỡng Thai Kỳ",
  ];

  return groups.map((name, i) => ({
    id: i + 1,
    name,
    description: `${name} được trang bị hệ thống máy móc hiện đại và đội ngũ y bác sĩ đầu ngành, đạt tiêu chuẩn chất lượng chăm sóc sức khỏe mẹ và bé quốc tế.`,
  }));
}

export const mockDescription = (imageUrl: string) =>
  `<div class="flex items-start text-base font-medium"><p>Khoa Sản Phụ khoa đã được chứng nhận chất lượng bởi các tổ chức y tế uy tín hàng đầu.</p></div><div class="flex items-start"><p>Chuyên cung cấp các dịch vụ chăm sóc sức khỏe sinh sản toàn diện, bao gồm theo dõi thai kỳ, chẩn đoán trước sinh, điều trị bệnh lý phụ khoa, và hỗ trợ sinh sản với tỷ lệ thành công cao.</p></div><img class="rounded-lg" src="${imageUrl}" /><div><span><p class="mb-1.5">Khám sản phụ khoa định kỳ là giải pháp tốt nhất để chị em phụ nữ bảo vệ sức khỏe bản thân và chuẩn bị một thai kỳ khỏe mạnh. Quy trình thăm khám thường bao gồm:</p><div class="mb-1.5 h-5"></div><p class="mb-1.5">Khám lâm sàng: Bác sĩ chuyên khoa sẽ tiến hành hỏi bệnh sử, kiểm tra các dấu hiệu sinh tồn, khám thai hoặc khám phụ khoa tổng quát để đánh giá tình trạng ban đầu.</p><p class="mb-1.5">Siêu âm kiểm tra: Sử dụng hệ thống siêu âm 2D/4D/5D tiên tiến nhất để theo dõi sự phát triển của thai nhi hoặc phát hiện sớm các bất thường tại tử cung, buồng trứng.</p><p class="mb-1.5">Xét nghiệm cận lâm sàng: Bao gồm xét nghiệm máu thường quy, xét nghiệm NIPT sàng lọc dị tật thai nhi, xét nghiệm nước tiểu, tầm soát ung thư cổ tử cung (Pap smear, HPV), và các xét nghiệm nội tiết tố theo chỉ định.</p><p>Lưu ý: Quy trình khám có thể thay đổi linh hoạt tùy thuộc vào mục đích khám (khám thai, khám phụ khoa, khám hiếm muộn) và tình trạng thực tế của từng khách hàng.</p></span></div>`;

export async function mockGetDepartments() {
  const groups = await mockGetDepartmentGroups();
  let id = 0;

  return groups.reduce(
    (res, group) =>
      res.concat(
        ["VIP", "Tiêu chuẩn", "Yêu cầu", "Chuyên sâu"].map((tier) => ({
          id: ++id,
          name: `${group.name} - ${tier}`,
          shortDescription: group.description,
          description: mockDescription(newsThumbnail),
          groupId: group.id,
        }))
      ),
    [] as Department[]
  );
}

export async function mockGetArticles() {
  return [
    {
      id: 1,
      title: "Các mốc siêu âm thai quan trọng mẹ bầu không thể bỏ lỡ",
      description:
        "Hướng dẫn chi tiết lịch khám thai và siêu âm sàng lọc dị tật định kỳ trong suốt 40 tuần thai.",
      category: "Kiến thức thai kỳ",
      timeAgo: "2 ngày trước",
      image: exploreKidHeight,
      content: mockDescription(exploreKidHeight),
    },
    {
      id: 2,
      title: "Dấu hiệu nhận biết chuyển dạ sinh non",
      description:
        "Cảnh báo những cơn gò bất thường và dấu hiệu vỡ ối sớm mẹ bầu cần lưu ý đi viện ngay.",
      category: "Sức khỏe sinh sản",
      timeAgo: "1 tuần trước",
      image: exploreBeach,
      content: mockDescription(exploreBeach),
    },
    {
      id: 3,
      title: "Tầm soát ung thư cổ tử cung: Hiểu đúng để phòng ngừa hiệu quả",
      description:
        "Bác sĩ chuyên khoa giải đáp về xét nghiệm Pap Smear và HPV, thời điểm vàng để thực hiện.",
      category: "Phụ khoa",
      timeAgo: "3 ngày trước",
      image: exploreScientist,
      content: mockDescription(exploreScientist),
    },
    {
      id: 4,
      title: "Chế độ dinh dưỡng chuẩn tránh tiểu đường thai kỳ",
      description:
        "Thực đơn gợi ý giúp mẹ bầu kiểm soát đường huyết mà vẫn đảm bảo thai nhi tăng cân đạt chuẩn.",
      category: "Dinh dưỡng mẹ bầu",
      timeAgo: "5 ngày trước",
      image: exploreRoom, // Giữ nguyên biến import để không lỗi code
      content: mockDescription(exploreRoom),
    },
    {
      id: 5,
      title: "Chăm sóc bé sơ sinh trong 30 ngày đầu tiên",
      description:
        "Cẩm nang hướng dẫn cách tắm bé, vệ sinh rốn và nhận biết các dấu hiệu sinh lý bình thường của trẻ sơ sinh.",
      category: "Mẹ & Bé",
      timeAgo: "1 ngày trước",
      image: exploreDishes,
      content: mockDescription(exploreDishes),
    },
    {
      id: 6,
      title: "Sự thật về thụ tinh trong ống nghiệm (IVF)",
      description:
        "Quy trình, tỷ lệ thành công và những điều các cặp vợ chồng hiếm muộn cần chuẩn bị trước khi làm IVF.",
      category: "Hỗ trợ sinh sản",
      timeAgo: "4 ngày trước",
      image: exploreOmega3,
      content: mockDescription(exploreOmega3),
    },
  ];
}

export async function mockGetFeedbackCategories() {
  return [
    "Thời gian chờ đợi khám",
    "Thái độ y bác sĩ/Nữ hộ sinh",
    "Chất lượng phòng lưu viện",
    "Trang thiết bị siêu âm/xét nghiệm",
    "Khác",
  ];
}

export const mocks = {
  getServices: mockGetServices,
  getDoctors: mockGetDoctors,
  getDepartments: mockGetDepartments,
  getDepartmentGroups: mockGetDepartmentGroups,
  getArticles: mockGetArticles,
  getAvailableTimeSlots: mockGetAvailableTimeSlots,
  getSchedules: mockGetSchedules,
  getInvoices: mockGetInvoices,
  getSymptoms: mockGetSymptoms,
  getFeedbackCategories: mockGetFeedbackCategories,
} as const;