
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ArrowLeft,
  UserPlus,
  CheckCircle2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { createMember } from "../../services/api/membersApi";
import type { CommitmentFrequency } from "../../services/api/membersApi";
import { useLanguage } from "../../context/LanguageContext";

export default function AddMemberPage() {
  const navigate = useNavigate();
  const { language } = useLanguage();

  const isEnglish = language === "en";
  const direction = isEnglish ? "ltr" : "rtl";

  const today = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");

  const todayValue = `${today.getFullYear()}-${pad(
    today.getMonth() + 1,
  )}-${pad(today.getDate())}`;

  const firstOfMonthValue = `${today.getFullYear()}-${pad(
    today.getMonth() + 1,
  )}-01`;

  const [values, setValues] = useState({
    FullName: "",
    Phone: "",
    JoiningDate: todayValue,
    Notes: "",
    AmountPerPeriod: "",
    Frequency: "MONTHLY" as CommitmentFrequency,
    EffectiveFrom: firstOfMonthValue,
  });

  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof values, value: string) => {
    setValues((old) => ({
      ...old,
      [key]: value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const amountText = values.AmountPerPeriod.trim();

    if (!/^\d+(\.\d{1,2})?$/.test(amountText)) {
      toast.error(
        isEnglish
          ? "Enter a valid amount with a maximum of two decimal places."
          : "أدخل مبلغًا صحيحًا بحد أقصى منزلتين عشريتين",
      );
      return;
    }

    const amountInCents = Math.round(Number(amountText) * 100);

    if (!Number.isSafeInteger(amountInCents) || amountInCents <= 0) {
      toast.error(
        isEnglish ? "Invalid commitment amount." : "قيمة الالتزام غير صحيحة",
      );
      return;
    }

    const effectiveFrom = `${values.EffectiveFrom.slice(0, 7)}-01`;
    const amount = amountInCents / 100;

    if (Number.isNaN(Date.parse(`${effectiveFrom}T00:00:00`))) {
      toast.error(
        isEnglish
          ? "Please select a valid commitment start date."
          : "يرجى تحديد تاريخ بداية التزام صحيح",
      );
      return;
    }

    setSaving(true);

    try {
      await createMember({
        FullName: values.FullName.trim(),
        Phone: values.Phone.trim() || undefined,
        JoiningDate: values.JoiningDate,
        Notes: values.Notes.trim() || undefined,
        AmountPerPeriod: amount,
        Frequency: values.Frequency,
        EffectiveFrom: effectiveFrom,
      });

      toast.success(
        isEnglish
          ? "Member and initial commitment added successfully."
          : "تم إضافة العضو والالتزام الأول بنجاح",
      );

      navigate("/members", { replace: true });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : isEnglish
            ? "Unable to add member."
            : "تعذر إضافة العضو";

      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="add-member-page"
      dir={direction}
      style={{
        textAlign: isEnglish ? "left" : "right",
      }}
    >
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {isEnglish ? "Members Directory" : "دليل الأعضاء"}
          </div>

          <h1>
            {isEnglish ? "Add New Member" : "إضافة عضو جديد"}
          </h1>

          <p>
            {isEnglish
              ? "Register a new member and set their commitment amount and frequency."
              : "تسجيل بيانات عضو جديد وإضافة قيمة الالتزام ودوريته."}
          </p>
        </div>

        <button
          type="button"
          className="button button-secondary"
          onClick={() => navigate("/members")}
        >
          {isEnglish ? <ArrowLeft size={17} /> : <ArrowRight size={17} />}
          {isEnglish ? "Back to Members" : "العودة للأعضاء"}
        </button>
      </div>

      <section className="add-member-card">
        <div className="add-member-card-header">
          <div className="add-member-icon">
            <UserPlus size={23} />
          </div>

          <div>
            <h2>{isEnglish ? "Member Information" : "بيانات العضو"}</h2>
            <p>
              {isEnglish
                ? "Enter the required information to add a new member."
                : "أدخل البيانات المطلوبة لإضافة العضو."}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="add-member-form-body">
            <div className="member-form-grid">
              <label>
                <span className="field-label">
                  {isEnglish ? "Member Name" : "اسم العضو"} *
                </span>

                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={values.FullName}
                  onChange={(e) => set("FullName", e.target.value)}
                  placeholder={
                    isEnglish ? "Full name" : "الاسم بالكامل"
                  }
                />
              </label>

              <label>
                <span className="field-label">
                  {isEnglish ? "Phone Number" : "رقم الهاتف"}
                </span>

                <input
                  maxLength={30}
                  value={values.Phone}
                  onChange={(e) => set("Phone", e.target.value)}
                  placeholder={
                    isEnglish ? "Phone number" : "رقم الهاتف"
                  }
                />
              </label>

              <label>
                <span className="field-label">
                  {isEnglish ? "Joining Date" : "تاريخ الانضمام"} *
                </span>

                <input
                  required
                  type="date"
                  value={values.JoiningDate}
                  onChange={(e) => set("JoiningDate", e.target.value)}
                />
              </label>

              <label>
                <span className="field-label">
                  {isEnglish
                    ? "Commitment Amount per Period"
                    : "قيمة الالتزام لكل فترة"} *
                </span>

                <input
                  required
                  type="number"
                  min="0.01"
                  max="10000000000000000"
                  step="0.01"
                  value={values.AmountPerPeriod}
                  onChange={(e) =>
                    set("AmountPerPeriod", e.target.value)
                  }
                  placeholder="500"
                />
              </label>

              <label>
                <span className="field-label">
                  {isEnglish ? "Commitment Frequency" : "دورية الالتزام"} *
                </span>

                <select
                  required
                  value={values.Frequency}
                  onChange={(e) =>
                    set(
                      "Frequency",
                      e.target.value as CommitmentFrequency,
                    )
                  }
                >
                  <option value="MONTHLY">
                    {isEnglish ? "Monthly" : "شهري"}
                  </option>

                  <option value="QUARTERLY">
                    {isEnglish ? "Quarterly" : "ربع سنوي"}
                  </option>

                  <option value="HALF_YEARLY">
                    {isEnglish ? "Semi-Annually" : "نصف سنوي"}
                  </option>

                  <option value="YEARLY">
                    {isEnglish ? "Annually" : "سنوي"}
                  </option>
                </select>
              </label>

              <label>
                <span className="field-label">
                  {isEnglish ? "Commitment Start Date" : "بداية الالتزام"} *
                </span>

                <input
                  required
                  type="month"
                  value={values.EffectiveFrom.slice(0, 7)}
                  onChange={(e) =>
                    set(
                      "EffectiveFrom",
                      e.target.value ? `${e.target.value}-01` : "",
                    )
                  }
                />
              </label>
            </div>

            <label className="add-member-notes">
              <span className="field-label">
                {isEnglish ? "Notes" : "ملاحظات"}
              </span>

              <textarea
                className="form-input"
                maxLength={500}
                rows={4}
                value={values.Notes}
                onChange={(e) => set("Notes", e.target.value)}
                placeholder={
                  isEnglish
                    ? "Optional notes..."
                    : "ملاحظات اختيارية..."
                }
              />
            </label>
          </div>

          <div className="add-member-actions">
                   <button
              type="submit"
              className="button button-primary"
              disabled={saving}
            >
              <CheckCircle2 size={17} />
              {saving
                ? isEnglish
                  ? "Saving..."
                  : "جارٍ الحفظ..."
                : isEnglish
                  ? "Add Member"
                  : "إضافة العضو"}
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => navigate("/members")}
              disabled={saving}
            >
              <X size={17} />
              {isEnglish ? "Cancel" : "إلغاء"}
            </button>

     
          </div>
        </form>
      </section>
    </div>
  );
}
