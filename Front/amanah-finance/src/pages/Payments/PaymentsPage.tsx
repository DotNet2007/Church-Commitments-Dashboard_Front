
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Save,
  X,
} from "lucide-react";
import { moneyToCents, centsToMoney } from "../../services/api/commitmentsApi";
import { toast } from "sonner";
import PageTitle from "../../components/common/PageTitle";
import { money } from "../../utils/formatters";

import {
  getPayments,
  getPaymentById,
  updatePayment,
  deletePayment,
  type PaymentRecord,
  type PaginationMeta,
} from "../../services/api/paymentsApi";

import { useLanguage } from "../../context/LanguageContext";
export default function PaymentsPage({ onAdd }: { onAdd: () => void }) {
  const { language , t  } = useLanguage();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);


const isEnglish = language === "en";
const direction = isEnglish ? "ltr" : "rtl";
const alignment = isEnglish ? "left" : "right";
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedPayment, setSelectedPayment] =
    useState<PaymentRecord | null>(null);
  const [editingPayment, setEditingPayment] = useState<PaymentRecord | null>(null);
  const [editReceiptNumber, setEditReceiptNumber] = useState("");
  const [editPaymentMethod, setEditPaymentMethod] = useState("CASH");
  const [editAmount, setEditAmount] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingPaymentId, setDeletingPaymentId] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 500);

    return () => {
      clearTimeout(timer);
    };
  }, [search]);


  useEffect(() => {
    let cancelled = false;

    // Wait until the user finishes typing
    if (search.trim() !== debouncedSearch) {
      return;
    }

    const loadPayments = async () => {
      setLoading(true);

      try {
        const response = await getPayments({
          page,
          limit,
          search: debouncedSearch || undefined,
        });

        if (!cancelled) {
          setPayments(response.data);
          setMeta(response.meta);
        }
      } catch (error) {
        if (!cancelled) {
         toast.error(
  t(
    error instanceof Error
      ? error.message
      : "تعذر تحميل المدفوعات"
  )
);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadPayments();

    return () => {
      cancelled = true;
    };
  }, [page, limit, search, debouncedSearch, refreshKey]);


 const totalAmountCents = payments.reduce(
  (sum, payment) => sum + moneyToCents(payment.Amount),
  0,
);

const totalAmount = centsToMoney(totalAmountCents);

  const formatDate = (date: string) =>
    new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(date));

  const formatMonth = (date: string) =>
    new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-US", {
      month: "long",
      year: "numeric",
    }).format(new Date(date));

const getPaymentMethod = (method: string) => {
  switch (method) {
    case "CASH":
      return isEnglish ? "Cash" : "نقداً";
    case "BANK":
      return isEnglish ? "Bank" : "بنك";
    case "INSTAPAY":
      return "InstaPay";
    default:
      return method;
  }
};

  const openPaymentDetails = async (id: number) => {
    try {
      const payment = await getPaymentById(id);
      setSelectedPayment(payment);
    } catch (error) {
   toast.error(
  t(
    error instanceof Error
      ? error.message
      : "تعذر تحميل تفاصيل الدفعة"
  )
);
    }
  };

  const openPaymentEditor = (payment: PaymentRecord) => {
    setEditingPayment(payment);
    setEditReceiptNumber(payment.ReceiptNumber ?? "");
    setEditPaymentMethod(payment.PaymentMethod);
    setEditAmount(String(payment.Amount));
  };

  const savePaymentChanges = async () => {
    if (!editingPayment) return;

    const amount = Number(editAmount);
   if (
  !Number.isFinite(amount) ||
  amount <= 0 ||
  !/^\d+(\.\d{1,2})?$/.test(editAmount.trim())
) {
  toast.error(
    t("يرجى إدخال مبلغ أكبر من صفر وبحد أقصى منزلتين عشريتين")
  );
  return;
}

    const body: { ReceiptNumber?: string; PaymentMethod?: string; Amount?: number } = {};
    const nextReceipt = editReceiptNumber.trim();
   if (!nextReceipt) {
  toast.error(t("يرجى إدخال رقم الإيصال"));
  return;
}
    if (nextReceipt !== editingPayment.ReceiptNumber) body.ReceiptNumber = nextReceipt;
    if (editPaymentMethod !== editingPayment.PaymentMethod) body.PaymentMethod = editPaymentMethod;
    if (amount !== Number(editingPayment.Amount)) body.Amount = amount;

    if (Object.keys(body).length === 0) {
      setEditingPayment(null);
      return;
    }

    setSavingEdit(true);
    try {
      const updated = await updatePayment(editingPayment.Id, body);
      setPayments((current) => current.map((payment) =>
        payment.Id === updated.Id
          ? { ...payment, ...updated, Member: updated.Member ?? payment.Member,
              Allocations: updated.Allocations ?? payment.Allocations }
          : payment
      ));
      setSelectedPayment((current) => current?.Id === updated.Id
        ? { ...current, ...updated, Member: updated.Member ?? current.Member,
            Allocations: updated.Allocations ?? current.Allocations }
        : current
      );
      setEditingPayment(null);
      setRefreshKey((key) => key + 1);
      window.dispatchEvent(new CustomEvent("amanah:payment-updated", {
        detail: { memberId: updated.MemberId },
      }));
      toast.success(
  t("تم تحديث الدفعة وإعادة تحميل التوزيعات بنجاح")
);
    } catch (error) {
      toast.error(
  t(error instanceof Error ? error.message : "تعذر تحديث الدفعة")
);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeletePayment = async (payment: PaymentRecord) => {
const confirmed = window.confirm(
  isEnglish
    ? `Are you sure you want to delete the payment for "${payment.Member?.FullName ?? "Unknown"}"?`
    : `هل أنت متأكد من حذف دفعة العضو "${payment.Member?.FullName ?? "غير معروف"}"؟`
);

if (!confirmed) return;
    if (!confirmed) return;

    setDeletingPaymentId(payment.Id);
    try {
      await deletePayment(payment.Id);
      setPayments((current) => current.filter((item) => item.Id !== payment.Id));
      setSelectedPayment((current) => current?.Id === payment.Id ? null : current);
      setRefreshKey((key) => key + 1);
      window.dispatchEvent(new CustomEvent("amanah:payment-deleted", {
        detail: { memberId: payment.MemberId },
      }));
     toast.success(t("تم حذف الدفعة بنجاح"));
    } catch (error) {
     toast.error(
  t(error instanceof Error ? error.message : "تعذر حذف الدفعة")
);
    } finally {
      setDeletingPaymentId(null);
    }
  };

  return (
    <>
      <PageTitle
        eyebrow="السجل المالي"
        title="إدارة المدفوعات"
        description="متابعة جميع الدفعات والمعاملات المالية المسجلة."
        action={
          <button className="button button-primary" onClick={onAdd}>
            <Plus size={16} />
            تسجيل دفعة جديدة
          </button>
        }
      />

      <div className="payment-summary-grid">
        <div className="summary-card">
          <span style={{ fontSize: 15, fontWeight: 'bold' }}>إجمالي المبالغ المعروضة</span>
          <strong>{money(totalAmount)}</strong>
          <small>مجموع الدفعات في الصفحة الحالية</small>
        </div>

        <div className="summary-card">
          <span style={{ fontSize: 15, fontWeight: 'bold' }}>عدد العمليات المعروضة</span>
          <strong>{payments.length}</strong>
          <small>عدد العمليات في الصفحة الحالية</small>
        </div>

        <div className="summary-card">
          <span style={{ fontSize: 15, fontWeight: 'bold' }}>نتائج البحث</span>
          <strong>{meta.total}</strong>
          <small>عدد العمليات المطابقة للبحث</small>
        </div>
      </div>
      <section className="filter-panel payment-filters">
        <div className="search-field">
          <Search size={15} />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="ابحث باسم العضو أو رقم الإيصال..."
          />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setPage(1);
              }}
              aria-label="مسح البحث"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* <div className="filter-row">
          <span className="filter-chip selected">
            <SlidersHorizontal size={12} />
            كل المدفوعات
          </span>
        </div> */}
      </section>

      <section className="members-section">
        <div className="list-heading">
          <div>
            <h2>سجل المدفوعات</h2>
            <p style={{ fontSize: 15 }}>جميع العمليات المالية المسجلة</p>
          </div>
        </div>

        <div className="panel members-table-panel">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>اسم العضو</th>
                  <th className="payment-centered-cell">المبلغ</th>
                  <th className="payment-centered-cell">{isEnglish ? "Payment Date" : "تاريخ الدفع"}</th>
                  <th className="payment-centered-cell">طريقة الدفع</th>
                  <th className="payment-centered-cell">رقم الإيصال</th>
                  <th className="actions-column payment-centered-cell">الإجراءات</th>
                </tr>
              </thead>

              <tbody>
                {loading && payments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center">
                      جارٍ تحميل المدفوعات...
                    </td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center">
                      لا توجد مدفوعات لعرضها
                    </td>
                  </tr>
                ) : (
                  payments.map((payment) => (
                    <tr key={payment.Id}>
                      <td>
                        <strong>{payment.Member?.FullName ?? "—"}</strong>
                      </td>

                      <td className="amount-cell payment-centered-cell">
                        {money(Number(payment.Amount))}
                      </td>

                      <td className="font-bold text-[#554A61] payment-centered-cell">{payment.PaymentDate ? formatDate(payment.PaymentDate) : "—"}</td>

                      <td className="payment-centered-cell payment-method-cell">
                        {getPaymentMethod(payment.PaymentMethod)}
                      </td>

                      <td className="id-cell payment-centered-cell">
                        {payment.ReceiptNumber}
                      </td>

                      <td className="actions-column payment-centered-cell">
                        <div className="payment-row-actions">
                        <button
                          type="button"
                          className="row-action"
                          title="عرض التفاصيل"
                          onClick={() =>
                            openPaymentDetails(payment.Id)
                          }
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          type="button"
                          className="row-action"
                          title="تعديل الدفعة"
                          onClick={() => openPaymentEditor(payment)}
                          disabled={deletingPaymentId === payment.Id}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="row-action"
                          title="حذف الدفعة نهائيًا"
                          onClick={() => void handleDeletePayment(payment)}
                          disabled={deletingPaymentId === payment.Id}
                        >
                          <Trash2 size={16} />
                        </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="pagination-controls" dir={direction}>
  <button
    type="button"
    className="button button-secondary"
    disabled={!meta.hasPreviousPage || loading}
    onClick={() => setPage((current) => current - 1)}
  >
    {isEnglish ? "Previous" : "السابق"}
  </button>

  <span>
    {isEnglish
      ? `Page ${meta.page} of ${meta.totalPages}`
      : `صفحة ${meta.page} من ${meta.totalPages}`}
  </span>

  <button
    type="button"
    className="button button-secondary"
    disabled={!meta.hasNextPage || loading}
    onClick={() => setPage((current) => current + 1)}
  >
    {isEnglish ? "Next" : "التالي"}
  </button>
</div>
        </div>
      </section>

      {/* Payment Details */}
      {selectedPayment && (
        <div
          className="modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setSelectedPayment(null);
            }
          }}
        >
         <section
  className="payment-modal"
  role="dialog"
  aria-modal="true"
  dir={direction}
  style={{
    direction,
    textAlign: alignment,
  }}
>
  <header
    className="modal-header"
    style={{ direction, textAlign: alignment }}
  >
    <div>
      <div className="eyebrow">
        {isEnglish ? "Transaction Details" : "تفاصيل المعاملة"}
      </div>

      <h2>
        {isEnglish ? "Payment Information" : "بيانات الدفعة"}
      </h2>
    </div>

    <button
      type="button"
      className="icon-button"
      onClick={() => setSelectedPayment(null)}
      aria-label={isEnglish ? "Close" : "إغلاق"}
    >
      <X size={19} />
    </button>
  </header>

  <div className="modal-body">
    <div className="allocation-box">
      <div
        className="allocation-row"
        style={{ fontSize: 15, direction }}
      >
        <span>{isEnglish ? "Member Name" : "اسم العضو"}</span>
        <b>{selectedPayment.Member.FullName}</b>
      </div>

      <div
        className="allocation-row"
        style={{ fontSize: 15, direction }}
      >
        <span>{isEnglish ? "Receipt Number" : "رقم الإيصال"}</span>
        <b>{selectedPayment.ReceiptNumber}</b>
      </div>

      <div
        className="allocation-row"
        style={{ fontSize: 15, direction }}
      >
        <span>{isEnglish ? "Amount" : "المبلغ"}</span>
        <b>{money(Number(selectedPayment.Amount))}</b>
      </div>

      <div
        className="allocation-row"
        style={{ fontSize: 15, direction }}
      >
        <span>{isEnglish ? "Payment Date" : "تاريخ الدفع"}</span>
        <b>{formatDate(selectedPayment.PaymentDate)}</b>
      </div>

      <div
        className="allocation-row"
        style={{ fontSize: 15, direction }}
      >
        <span>{isEnglish ? "Payment Method" : "طريقة الدفع"}</span>
        <b>{getPaymentMethod(selectedPayment.PaymentMethod)}</b>
      </div>

      {selectedPayment.Notes && (
        <div
          className="allocation-row"
          style={{ fontSize: 15, direction }}
        >
          <span>{isEnglish ? "Notes" : "ملاحظات"}</span>
          {/* <b>{selectedPayment.Notes}</b> */}
          <b>-</b>
        </div>
      )}

      <div
        className="section-label"
        style={{
          fontSize: 20,
          direction,
          textAlign: alignment,
        }}
      >
        {isEnglish ? "Payment Allocation" : "توزيع الدفعة"}
      </div>

      {selectedPayment.Allocations.map((allocation) => (
        <div
          className="allocation-row"
          style={{ fontSize: 15, direction }}
          key={allocation.Id}
        >
          <span>{formatMonth(allocation.PeriodMonth)}</span>
          <b>{money(Number(allocation.AllocatedAmount))}</b>
        </div>
      ))}
    </div>
  </div>

  <footer
    className="modal-footer"
    style={{
      direction,
      display: "flex",
      justifyContent: "flex-end",
    }}
  >
    <button
      type="button"
      className="button button-secondary"
      onClick={() => setSelectedPayment(null)}
    >
      {isEnglish ? "Close" : "إغلاق"}
    </button>
  </footer>
</section>
        </div>
      )}

      {/* Edit Payment */}
     {editingPayment && (
  <div
    className="modal-backdrop"
    dir={direction}
    onMouseDown={(e) => {
      if (e.target === e.currentTarget && !savingEdit) {
        setEditingPayment(null);
      }
    }}
  >
    <section
      className="payment-modal"
      role="dialog"
      aria-modal="true"
      dir={direction}
      style={{ direction, textAlign: alignment }}
    >
      <header
        className="payment-edit-header"
        style={{ direction, textAlign: alignment }}
      >
        <div className="payment-edit-heading">
          <span className="payment-edit-eyebrow">
            {isEnglish
              ? "Payments / Edit Transaction"
              : "المدفوعات / تعديل معاملة"}
          </span>

          <h2>
            {isEnglish ? "Edit Payment" : "تعديل الدفعة"}
          </h2>

          <p>
            {isEnglish
              ? "Update the receipt details, payment method, or payment amount."
              : "حدّث بيانات الإيصال أو طريقة الدفع أو قيمة الدفعة"}
          </p>
        </div>

        <button
          type="button"
          className="payment-edit-close"
          onClick={() => setEditingPayment(null)}
          disabled={savingEdit}
          aria-label={isEnglish ? "Close" : "إغلاق"}
        >
          <X size={19} />
        </button>
      </header>

      <div className="payment-edit-body">
        <div className="payment-edit-fields">
          <label className="payment-edit-field">
            <span>
              {isEnglish ? "Receipt Number" : "رقم الإيصال"}
            </span>

            <input
              value={editReceiptNumber}
              onChange={(e) => setEditReceiptNumber(e.target.value)}
              disabled={savingEdit}
              placeholder={
                isEnglish
                  ? "Enter receipt number"
                  : "أدخل رقم الإيصال"
              }
              dir="ltr"
              style={{ textAlign: alignment }}
            />
          </label>

          <label className="payment-edit-field">
            <span>
              {isEnglish ? "Payment Method" : "طريقة الدفع"}
            </span>

            <select
              value={editPaymentMethod}
              onChange={(e) => setEditPaymentMethod(e.target.value)}
              disabled={savingEdit}
              dir={direction}
              style={{ textAlign: alignment }}
            >
              <option value="CASH">
                {isEnglish ? "Cash" : "نقدًا"}
              </option>

              <option value="INSTAPAY">
                {isEnglish ? "InstaPay" : "إنستاباي"}
              </option>
            </select>
          </label>

          <label className="payment-edit-field payment-edit-amount-field">
            <span>
              {isEnglish ? "Amount (EGP)" : "المبلغ (ج.م)"}
            </span>

            <div className="payment-edit-amount-wrap">
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
                disabled={savingEdit}
                placeholder="0.00"
                inputMode="decimal"
                dir="ltr"
                style={{ textAlign: alignment }}
              />

              <span>{isEnglish ? "EGP" : "ج.م"}</span>
            </div>
          </label>
        </div>

        <div
          className="payment-edit-notice"
          dir={direction}
          style={{ textAlign: alignment }}
        >
          <span className="payment-edit-notice-icon">i</span>

          <p>
            {isEnglish
              ? "When the amount changes, the system will automatically redistribute all of the member's payments and update the balance and allocations."
              : "عند تغيير المبلغ، سيعيد النظام توزيع مدفوعات العضو بالكامل وتحديث الرصيد والتوزيعات تلقائيًا."}
          </p>
        </div>
      </div>

      <footer
        className="payment-edit-footer"
        style={{
          direction,
          display: "flex",
          justifyContent: "flex-end",
          gap: "12px",
        }}
      >
        
        <button
          type="button"
          className="payment-edit-save"
          onClick={() => void savePaymentChanges()}
          disabled={savingEdit}
        >
          <Save size={17} />

          {savingEdit
            ? isEnglish
              ? "Saving Changes..."
              : "جارٍ حفظ التعديلات..."
            : isEnglish
              ? "Save Changes"
              : "حفظ التعديلات"}
        </button>
        <button
          type="button"
          className="payment-edit-cancel"
          onClick={() => setEditingPayment(null)}
          disabled={savingEdit}
        >
          {isEnglish ? "Cancel" : "إلغاء"}
        </button>

      </footer>
    </section>
  </div>
)}
    </>
  );
}
