import { askFormState } from "@/state";
import { useAtom } from "jotai";
import FabForm from "@/components/form/fab-form";
import { useResetAtom } from "jotai/utils";
import SymptomInquiry from "@/components/form/symptom-inquiry";
import { useState } from "react";
import QuestionSentSuccessfully from "./success";
import DepartmentPicker from "@/components/form/department-picker";
import toast from "react-hot-toast";
import { postInquiry } from "@/utils/api";

export default function AskPage() {
  const [formData, setFormData] = useAtom(askFormState);
  const resetFormData = useResetAtom(askFormState);

  const [isSubmitted, setIsSubmitted] = useState(false);

  if (isSubmitted) {
    return <QuestionSentSuccessfully />;
  }

  return (
    <FabForm
      onSubmit={async () => {
        try {
          await postInquiry(formData);
          toast.success("Gửi câu hỏi thành công");
          setIsSubmitted(true);
          resetFormData();
        } catch (e) {
          toast.error("Gửi thất bại, vui lòng thử lại");
        }
      }}
      fab={{
        children: "Gửi câu hỏi",
        disabled:
          !formData.symptoms.length ||
          !formData.description.trim().length ||
          !formData.department,
        onDisabledClick() {
          toast.error("Vui lòng điền đầy đủ thông tin!");
        },
      }}
    >
      <SymptomInquiry
        value={formData}
        onChange={setFormData}
        render={({ symptom, description }) => (
          <>
            <DepartmentPicker
              label="Gửi đến khoa"
              placeholder="Chưa rõ"
              value={formData.department}
              onChange={(department) =>
                setFormData((prev) => ({ ...prev, department }))
              }
            />
            {symptom}
            {description}
          </>
        )}
      />
    </FabForm>
  );
}
