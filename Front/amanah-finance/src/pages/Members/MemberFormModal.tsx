
import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, X } from "lucide-react";
import type {
  MemberRecord,
  CommitmentFrequency,
} from "../../services/api/membersApi";
import { toast } from "sonner";
import { useLanguage } from "../../context/LanguageContext";
export interface MemberFormValues {
  FullName: string;
  Phone: string;
  JoiningDate: string;
  Notes: string;
  AmountPerPeriod: string;
  Frequency: CommitmentFrequency;
  EffectiveFrom: string;
}
const originalDemoNote =
  "Fictional demo record. Safe to edit or delete.";

const translatedDemoNote =
  "بيانات تجريبية وهمية، يمكنك تعديلها أو حذفها بأمان.";


type Props = {
  member: MemberRecord | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (values: MemberFormValues) => void;
};

const today = new Date();

const todayValue = [
  today.getFullYear(),
  String(today.getMonth() + 1).padStart(2, "0"),
  String(today.getDate()).padStart(2, "0"),
].join("-");

const dateValue = (value?: string) =>
  value ? value.slice(0, 10) : "";

export default function MemberFormModal({
  member,
  saving,
  onClose,
  onSubmit,
}: Props) {
  const { language } = useLanguage();
  const isEnglish = language === "en";
  const direction = isEnglish ? "ltr" : "rtl";
  const alignment = isEnglish ? "left" : "right";

  const [values, setValues] = useState<MemberFormValues>({
    FullName: "",
    Phone: "",
    JoiningDate: todayValue,
    Notes: "",
    AmountPerPeriod: "",
    Frequency: "MONTHLY",
    EffectiveFrom: todayValue,
  });

  const displayedNotes =
  !isEnglish && values.Notes === originalDemoNote
    ? translatedDemoNote
    : values.Notes;

  useEffect(() => {
    if (!member) {
      setValues({
        FullName: "",
        Phone: "",
        JoiningDate: todayValue,
        Notes: "",
        AmountPerPeriod: "",
        Frequency: "MONTHLY",
        EffectiveFrom: todayValue,
      });
      return;
    }

    const latest = [...(member.Commitments ?? [])].sort(
      (a, b) =>
        new Date(b.EffectiveFrom).getTime() -
        new Date(a.EffectiveFrom).getTime(),
    )[0];

    setValues({
      FullName: member.FullName,
      Phone: member.Phone ?? "",
      JoiningDate: dateValue(member.JoiningDate),
      Notes: member.Notes ?? "",
      AmountPerPeriod: latest
        ? String(latest.AmountPerPeriod)
        : "",
      Frequency: latest?.Frequency ?? "MONTHLY",
      EffectiveFrom: latest
        ? dateValue(latest.EffectiveFrom)
        : todayValue,
    });
  }, [member]);

  const set = (key: keyof MemberFormValues, value: string) => {
    setValues((old) => ({
      ...old,
      [key]: value,
    }));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!member) {
      const amountText = values.AmountPerPeriod.trim();

      if (!/^\d+(\.\d{1,2})?$/.test(amountText)) {
        toast.error(
          isEnglish
            ? "Enter a valid amount with up to two decimal places."
            : "أدخل مبلغًا صحيحًا بحد أقصى منزلتين عشريتين",
        );
        return;
      }

      const [whole, decimal = ""] = amountText.split(".");
      const cents =
        Number(whole) * 100 +
        Number(decimal.padEnd(2, "0"));

      if (!Number.isSafeInteger(cents) || cents <= 0) {
        toast.error(
          isEnglish
            ? "Invalid obligation amount."
            : "قيمة الالتزام غير صحيحة",
        );
        return;
      }
    }

    onSubmit(values);
  };

  const frequencies: {
    value: CommitmentFrequency;
    label: string;
  }[] = [
    {
      value: "MONTHLY",
      label: isEnglish ? "Monthly" : "شهري",
    },
    {
      value: "QUARTERLY",
      label: isEnglish ? "Quarterly" : "ربع سنوي",
    },
    {
      value: "HALF_YEARLY",
      label: isEnglish ? "Half-Yearly" : "نصف سنوي",
    },
    {
      value: "YEARLY",
      label: isEnglish ? "Yearly" : "سنوي",
    },
  ];

  return (
    <div
      className="modal-backdrop"
      dir={direction}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <section
  className="payment-modal member-form-modal"
  role="dialog"
  aria-modal="true"
  aria-labelledby="member-form-title"
  dir={direction}
  style={{ direction, textAlign: alignment }}
>
        <header
          className="modal-header"
          style={{
            direction,
            textAlign: alignment,
          }}
        >
          <div>
            <div className="eyebrow">
              {isEnglish
                ? "Members Directory"
                : "دليل الأعضاء"}
            </div>

            <h2 id="member-form-title">
              {member
                ? isEnglish
                  ? "Edit Member Details"
                  : "تعديل بيانات العضو"
                : isEnglish
                  ? "Add New Member"
                  : "إضافة عضو جديد"}
            </h2>
          </div>

          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            disabled={saving}
            aria-label={isEnglish ? "Close" : "إغلاق"}
          >
            <X size={19} />
          </button>
        </header>

        <form onSubmit={submit}>
          <div className="modal-body member-form-body">
            <div
  className="member-form-grid"
  dir={direction}
  style={{ direction }}
>
        <label style={{ textAlign: alignment }}>
  <span className="field-label">
    {isEnglish ? "Member Name *" : "اسم العضو *"}
  </span>

  <input
    required
    minLength={2}
    maxLength={150}
    value={values.FullName}
    onChange={(e) => set("FullName", e.target.value)}
    placeholder={isEnglish ? "Full name" : "الاسم بالكامل"}
    dir={direction}
    style={{ textAlign: alignment }}
  />
</label>

              <label style={{ textAlign: alignment }}>
                <span className="field-label">
                  {isEnglish ? "Phone Number" : "رقم الهاتف"}
                </span>

                <input
                  maxLength={30}
                  value={values.Phone}
                  onChange={(e) =>
                    set("Phone", e.target.value)
                  }
                  placeholder={
                    isEnglish ? "Phone number" : "رقم الهاتف"
                  }
                  dir={direction}
                  style={{ textAlign: alignment }}
                />
              </label>

              <label style={{ textAlign: alignment }}>
                <span className="field-label">
                  {isEnglish
                    ? "Joining Date *"
                    : "تاريخ الانضمام *"}
                </span>

                <input
                  required
                  type="date"
                  value={values.JoiningDate}
                  onChange={(e) =>
                    set("JoiningDate", e.target.value)
                  }
                  dir={direction}
                  style={{ textAlign: alignment }}
                />
              </label>

              {!member && (
                <>
                  <label style={{ textAlign: alignment }}>
                    <span className="field-label">
                      {isEnglish
                        ? "Obligation Amount per Period *"
                        : "قيمة الالتزام لكل فترة *"}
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
                      dir="ltr"
                      style={{ textAlign: alignment }}
                    />
                  </label>

                  <label style={{ textAlign: alignment }}>
                    <span className="field-label">
                      {isEnglish
                        ? "Obligation Frequency *"
                        : "دورية الالتزام *"}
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
                      dir={direction}
                      style={{ textAlign: alignment }}
                    >
                      {frequencies.map((item) => (
                        <option
                          key={item.value}
                          value={item.value}
                        >
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={{ textAlign: alignment }}>
                    <span className="field-label">
                      {isEnglish
                        ? "Obligation takes effect from *"
                        : "بداية الالتزام *"}
                    </span>

                    <input
                      required
                      type="date"
                      value={values.EffectiveFrom}
                      onChange={(e) =>
                        set("EffectiveFrom", e.target.value)
                      }
                      dir="ltr"
                      style={{ textAlign: alignment }}
                    />
                  </label>
                </>
              )}
            </div>

            <label
  className="member-notes-field"
  style={{ textAlign: alignment }}
>
  <span className="field-label">
    {isEnglish ? "Notes" : "ملاحظات"}
  </span>

<textarea
  maxLength={500}
  rows={3}
  value={displayedNotes}
  onChange={(e) => set("Notes", e.target.value)}
  placeholder={
    isEnglish
      ? "Optional notes..."
      : "ملاحظات اختيارية..."
  }
  dir={direction}
  style={{ textAlign: alignment }}
/>
</label>
            {member && (
              <p
                style={{
                  fontSize: 15,
                  direction,
                  textAlign: alignment,
                }}
                className="member-form-hint"
              >
                {isEnglish
                  ? "Editing member details does not change the obligation or obligation history."
                  : "تعديل بيانات العضو لا يغيّر الالتزام أو سجل الالتزامات."}
              </p>
            )}
          </div>

        <footer
  className="modal-footer"
  style={{
    direction,
    display: "flex",
    justifyContent: "flex-end",
    gap: "12px",
  }}
>
  <button
    type="submit"
    className="button button-primary"
    disabled={saving}
  >
    <CheckCircle2 size={16} />

    {saving
      ? isEnglish
        ? "Saving..."
        : "جارٍ الحفظ..."
      : member
        ? isEnglish
          ? "Save Changes"
          : "حفظ التعديلات"
        : isEnglish
          ? "Add Member"
          : "إضافة العضو"}
  </button>

  <button
    type="button"
    className="button button-secondary"
    onClick={onClose}
    disabled={saving}
  >
    {isEnglish ? "Cancel" : "إلغاء"}
  </button>
</footer>
        </form>
      </section>
    </div>
  );
}
