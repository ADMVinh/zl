import { TimeSlot, AvailableTimeSlots } from "@/types";

export function formatPrice(price: number): string {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    currencyDisplay: "code",
  }).format(price);
}

export const formatDayName = (date: Date): string => {
  const days = [
    "Chủ nhật",
    "Thứ hai",
    "Thứ ba",
    "Thứ tư",
    "Thứ năm",
    "Thứ sáu",
    "Thứ bảy",
  ];
  return days[date.getDay()];
};

export const formatFullDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${day}/${month}/${year}`;
};

export const formatShortDate = (date: Date): string => {
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${month}.${day}`;
};

export const formatTimeSlot = ({ hour, half }: TimeSlot["time"]): string => {
  return `${hour.toString().padStart(2, "0")}:${half ? "30" : "00"}`;
};



export function generateRealTimeSlots(): AvailableTimeSlots[] {
  const START_HOUR = 8; 
  const END_HOUR = 21;  

 
  const slots: AvailableTimeSlots[] = [];
  
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();

  // Tạo lịch cho 7 ngày tính từ ngày hiện tại
  for (let i = 0; i < 7; i++) {
    const date = new Date();
    date.setDate(now.getDate() + i);
    // Đưa giờ/phút/giây về 0 để đồng bộ ngày
    date.setHours(0, 0, 0, 0);

    const isToday = i === 0;
    
    // Khai báo rõ kiểu dữ liệu cho mảng chứa các khung giờ trong ngày
    const dailySlots: { hour: number; half: boolean; isAvailable: boolean }[] = [];

    for (let hour = START_HOUR; hour < END_HOUR; hour++) {
      const isFullHourPast = isToday && (hour < currentHour || (hour === currentHour && currentMinute > 0));
      if (!isFullHourPast) {
        dailySlots.push({
          hour,
          half: false,
          isAvailable: true, // Có thể gọi API kiểm tra trạng thái thực tế từ Database ở đây
        });
      }

      // 2. Khung giờ rưỡi (VD: 08:30)
      const isHalfHourPast = isToday && (hour < currentHour || (hour === currentHour && currentMinute > 30));
      if (!isHalfHourPast) {
        dailySlots.push({
          hour,
          half: true,
          isAvailable: true,
        });
      }
    }

    // Chỉ đẩy ngày này vào danh sách nếu trong ngày đó CÒN slot trống
    if (dailySlots.length > 0) {
      slots.push({
        date,
        slots: dailySlots,
      });
    }
  }

  // Bù ngày: Nếu người dùng truy cập lúc 21h30 (hết giờ làm), mảng 'slots' sẽ chỉ có 6 ngày.
  // Đoạn code dưới đây bù thêm 1 ngày ở tuần kế tiếp để luôn đảm bảo có đủ 7 ngày lựa chọn.
  if (slots.length < 7) {
    const extraDate = new Date();
    extraDate.setDate(now.getDate() + 7); // Tính ngày của tuần sau
    extraDate.setHours(0, 0, 0, 0);
    
    // Khai báo rõ kiểu dữ liệu cho mảng bù giờ
    const extraSlots: { hour: number; half: boolean; isAvailable: boolean }[] = [];
    
    for (let hour = START_HOUR; hour < END_HOUR; hour++) {
      extraSlots.push({ hour, half: false, isAvailable: true });
      extraSlots.push({ hour, half: true, isAvailable: true });
    }
    
    slots.push({ date: extraDate, slots: extraSlots });
  }

  return slots;
}