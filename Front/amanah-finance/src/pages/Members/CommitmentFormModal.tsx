
import { useState, type FormEvent } from "react";
import { CheckCircle2, X } from "lucide-react";
import type { CommitmentFrequency } from "../../services/api/membersApi";

type Props = {
  currentAmount: string | number;
  currentFrequency: CommitmentFrequency;
  effectiveFrom: string;
  joiningDate: string;
  saving: boolean;
  language: "ar" | "en";
  onClose: () => void;
  onSubmit: (values: {
    AmountPerPeriod: number;
    Frequency: CommitmentFrequency;
    EffectiveFrom: string;
  }) => void;
};

export default function CommitmentFormModal({
  currentAmount,
  currentFrequency,
  joiningDate,
  saving,
  language,
  onClose,
  onSubmit,
}: Props) {
  const isEnglish = language === "en";
  const direction = isEnglish ? "ltr" : "rtl";
  const alignment = isEnglish ? "left" : "right";

  const [amount, setAmount] = useState(String(currentAmount));
  const [frequency, setFrequency] =
    useState<CommitmentFrequency>(currentFrequency);

  const minimumStartMonth = joiningDate.slice(0, 7);

  const now = new Date();
  const nextMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    1,
  );

  const nextMonthValue = [
    nextMonth.getFullYear(),
    String(nextMonth.getMonth() + 1).padStart(2, "0"),
  ].join("-");

  const [startMonth, setStartMonth] = useState(
    nextMonthValue < minimumStartMonth
      ? minimumStartMonth
      : nextMonthValue,
  );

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
      label: isEnglish ? "Every 3 months" : "كل 3 شهور",
    },
    {
      value: "HALF_YEARLY",
      label: isEnglish ? "Every 6 months" : "كل 6 شهور",
    },
    {
      value: "YEARLY",
      label: isEnglish ? "Yearly" : "سنوي",
    },
  ];

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const amountPerPeriod = Number(amount);

    if (
      !Number.isFinite(amountPerPeriod) ||
      amountPerPeriod <= 0 ||
      !startMonth
    ) {
      return;
    }

    onSubmit({
      AmountPerPeriod: amountPerPeriod,
      Frequency: frequency,
      EffectiveFrom: `${startMonth}-01`,
    });
  };

  return (
    <div
      className="modal-backdrop"
      dir={direction}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <section
        className="payment-modal member-form-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="commitment-form-title"
        dir={direction}
        style={{ textAlign: alignment }}
      >
        <header
          className="modal-header"
          style={{ direction, textAlign: alignment }}
        >
          <div>
            <div className="eyebrow">
              {isEnglish
                ? "Obligations Management"
                : "إدارة الالتزامات"}
            </div>

            <h2 id="commitment-form-title">
              {isEnglish ? "Edit obligation" : "تعديل الالتزام"}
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
  dir={isEnglish ? "ltr" : "rtl"}
  style={{
    direction: isEnglish ? "ltr" : "rtl",
  }}
>
              <label style={{ textAlign: alignment }}>
                <span className="field-label">
                  {isEnglish
                    ? "Obligation amount per period *"
                    : "قيمة الالتزام لكل فترة *"}
                </span>

                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  dir="ltr"
                  style={{ textAlign: alignment }}
                  onChange={(event) =>
                    setAmount(event.target.value)
                  }
                />
              </label>

              <label style={{ textAlign: alignment }}>
                <span className="field-label">
                  {isEnglish
                    ? "Obligation frequency *"
                    : "تكرار الالتزام *"}
                </span>

                <select
                  required
                  value={frequency}
                  dir={direction}
                  style={{ textAlign: alignment }}
                  onChange={(event) =>
                    setFrequency(
                      event.target.value as CommitmentFrequency,
                    )
                  }
                >
                  {frequencies.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

            <label
  style={{
    textAlign: isEnglish ? "left" : "right",
    gridColumn: isEnglish ? "1" : undefined,
  }}
>
  <span className="field-label">
    {isEnglish
      ? "Obligation takes effect from *"
      : "يبدأ تطبيق الالتزام من *"}
  </span>

  <input
    required
    type="month"
    min={minimumStartMonth}
    value={startMonth}
    dir="ltr"
    style={{
      textAlign: isEnglish ? "left" : "right",
    }}
    onChange={(event) => setStartMonth(event.target.value)}
  />
</label>
            </div>

            <p
              style={{
                fontSize: 15,
                textAlign: alignment,
                direction,
              }}
              className="member-form-hint"
            >
              {isEnglish
                ? "The entered amount is the total amount due per period, not the monthly amount. Previous obligation history will be retained and affected financial distributions will be re-evaluated before confirmation."
                : "المبلغ المدخل هو إجمالي المبلغ المستحق لكل فترة، وليس المبلغ الشهري. سيتم الاحتفاظ بسجل الالتزامات السابقة وإعادة تقييم التوزيعات المالية المتأثرة قبل التأكيد."}
            </p>
          </div>

          <footer
            className="modal-footer"
            style={{ direction }}
          >
                <button
              type="submit"
              className="button button-primary"
              disabled={
                saving ||
                !startMonth ||
                startMonth < minimumStartMonth ||
                !Number.isFinite(Number(amount)) ||
                Number(amount) <= 0
              }
            >
              <CheckCircle2 size={16} />

              {saving
                ? isEnglish
                  ? "Preparing..."
                  : "جارٍ التحضير..."
                : isEnglish
                  ? "Preview Change"
                  : "معاينة التغيير"}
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
