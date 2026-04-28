import FabForm from "@/components/form/fab-form";
import SymptomInquiry from "@/components/form/symptom-inquiry";
import { bookingFormState } from "@/state";
import { useAtom } from "jotai";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { postBooking } from "@/utils/api";

export default function Step2() {
  const [formData, setFormData] = useAtom(bookingFormState);
  const navigate = useNavigate();

  return (
    <FabForm
      fab={{
        children: "Đặt lịch khám",
        disabled:
          !formData.symptoms.length || !formData.description.trim().length,
        onDisabledClick() {
          toast.error("Vui lòng điền đầy đủ thông tin!");
        },
      }}
      onSubmit={async () => {
        try {
          await postBooking(formData);
          navigate("/booking/3", {
            viewTransition: true,
          });
        } catch (e) {
          toast.error("Đặt lịch thất bại, vui lòng thử lại");
        }
      }}
    >
      <SymptomInquiry value={formData} onChange={setFormData} />
    </FabForm>
  );
}
