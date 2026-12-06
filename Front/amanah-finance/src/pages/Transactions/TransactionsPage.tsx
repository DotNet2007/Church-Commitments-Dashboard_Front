import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";

import PageTitle from "../../components/common/PageTitle";
import {
  getAccounts,
  type AccountRecord,
} from "../../services/api/accountsApi";
import { ApiError } from "../../services/api/api";
import {
  createExpense,
  createRevenue,
  deleteExpense,
  deleteRevenue,
  getExpense,
  getExpenses,
  getRevenue,
  getRevenues,
  updateExpense,
  updateRevenue,
  type ExpenseRecord,
  type RevenueRecord,
  type PaymentMethod,
  type RevenueTransactionType,
  type PaginationMeta,
  type JournalEntry,
} from "../../services/api/transactionsApi";

import { useLanguage } from "../../context/LanguageContext";
type Kind = "expenses" | "revenues";
type Transaction = ExpenseRecord | RevenueRecord;

const today = () => {
  const date = new Date();
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
};
const getCurrentLocale = () =>
  document.documentElement.lang === "en" ? "en-US" : "ar-EG";

const money = (
  value: string | number | null | undefined,
  locale: string = getCurrentLocale(),
) =>
  new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));
const dateLabel = (value: string, locale: string = getCurrentLocale()) =>
  new Date(value).toLocaleDateString(locale);
const cents = (value: string | number) => Math.round(Number(value || 0) * 100);

// Safely evaluates basic arithmetic expressions without using eval().
function calculateExpression(expression: string): number | null {
  const input = expression.replace(/\s/g, "");
  if (!input) return 0;
  if (!/^[\d.+\-*/()]+$/.test(input)) return null;

  try {
    const tokens = input.match(/\d*\.?\d+|[()+\-*/]/g);
    if (!tokens || tokens.join("") !== input) return null;
    let index = 0;

    const parseExpression = (): number => {
      let value = parseTerm();
      while (tokens[index] === "+" || tokens[index] === "-") {
        const operator = tokens[index++];
        const right = parseTerm();
        value = operator === "+" ? value + right : value - right;
      }
      return value;
    };

    const parseTerm = (): number => {
      let value = parseFactor();
      while (tokens[index] === "*" || tokens[index] === "/") {
        const operator = tokens[index++];
        const right = parseFactor();
        if (operator === "/" && right === 0) throw new Error("Division by zero");
        value = operator === "*" ? value * right : value / right;
      }
      return value;
    };

    const parseFactor = (): number => {
      if (tokens[index] === "+") {
        index++;
        return parseFactor();
      }
      if (tokens[index] === "-") {
        index++;
        return -parseFactor();
      }
      if (tokens[index] === "(") {
        index++;
        const value = parseExpression();
        if (tokens[index++] !== ")") throw new Error("Invalid expression");
        return value;
      }
      const token = tokens[index++];
      const value = Number(token);
      if (!token || !Number.isFinite(value)) throw new Error("Invalid number");
      return value;
    };

    const result = parseExpression();
    if (index !== tokens.length || !Number.isFinite(result)) return null;
    return Math.round((result + Number.EPSILON) * 100) / 100;
  } catch {
    return null;
  }
}
const isExpense = (kind: Kind): kind is "expenses" => kind === "expenses";

type FormState = {
  date: string;
  categoryId: string;
  subcategoryId: string;
  description: string;
  receiptNumber: string;
  total: string;
  paymentMethod: PaymentMethod;
  cash: string;
  bank: string;
  transactionType: RevenueTransactionType;
  accountId: string;
  receiptStart: string;
  receiptEnd: string;
};
const emptyForm = (): FormState => ({
  date: today(),
  categoryId: "",
  subcategoryId: "",
  description: "",
  receiptNumber: "",
  total: "",
  paymentMethod: "CASH",
  cash: "",
  bank: "",
  transactionType: "INDIVIDUAL",
  accountId: "",
  receiptStart: "",
  receiptEnd: "",
});

function initialForm(kind: Kind, record?: Transaction): FormState {
  const form = emptyForm();

  // New revenue starts with Cash selected and a visible, editable cash amount.
  if (!record && !isExpense(kind)) {
    form.cash = "0.00";
    form.bank = "0.00";
  }

  if (!record) return form;
  form.date = record.TransactionDate.slice(0, 10);
  form.description = record.Description ?? "";
  form.total = String(record.TotalAmount);
  form.cash = String(record.CashAmount);
  form.bank = String(record.BankAmount);
  if (isExpense(kind)) {
    const expense = record as ExpenseRecord;
    form.categoryId = String(expense.CategoryId);
    form.subcategoryId = expense.SubcategoryId
      ? String(expense.SubcategoryId)
      : "";
    form.receiptNumber = expense.ReceiptNumber ?? "";
    form.paymentMethod = expense.PaymentMethod;
  } else {
    const revenue = record as RevenueRecord;
    form.accountId = String(revenue.AccountId);
    form.transactionType = revenue.TransactionType;
    form.paymentMethod =
      cents(revenue.CashAmount) > 0 && cents(revenue.BankAmount) > 0
        ? "SPLIT"
        : cents(revenue.BankAmount) > 0
          ? "BANK"
          : "CASH";
    form.receiptNumber =
      revenue.ReceiptNumber == null ? "" : String(revenue.ReceiptNumber);
    form.receiptStart =
      revenue.ReceiptRangeStart == null
        ? ""
        : String(revenue.ReceiptRangeStart);
    form.receiptEnd =
      revenue.ReceiptRangeEnd == null ? "" : String(revenue.ReceiptRangeEnd);
  }
  return form;
}

function PaymentFields({
  form,
  setForm,
  revenue,
}: {
  form: FormState;
  setForm: (next: FormState) => void;
  revenue: boolean;
}) {
  const { language } = useLanguage();
const isEnglish = language === "en";
  const update = (key: "cash" | "bank", value: string) => {
    const next = { ...form, [key]: value };

    if (form.paymentMethod === "CASH") {
      next.cash = form.total;
      next.bank = "0";
    } else if (form.paymentMethod === "BANK") {
      next.cash = "0";
      next.bank = form.total;
    } else if (form.paymentMethod === "SPLIT") {
      // Whichever side the user edits, calculate the other side as the remainder.
      const remainingCents = Math.max(0, cents(form.total) - cents(value));
      if (key === "cash") {
        next.bank = (remainingCents / 100).toFixed(2);
      } else {
        next.cash = (remainingCents / 100).toFixed(2);
      }
    }

    setForm(next);
  };
  const total = Number(form.total || 0);
  return (
    <div className="transaction-payment-fields">
      <div className="transaction-field">
        <label htmlFor="transaction-cash">
         {isEnglish ? "Cash Amount" : "المبلغ النقدي"} <b>*</b>
        </label>
        <input
          id="transaction-cash"
          type="number"
          min="0"
          step="0.01"
          value={form.cash}
          disabled={form.paymentMethod !== "SPLIT"}
          onChange={(e) => update("cash", e.target.value)}
        />
      </div>
      <div className="transaction-field">
        <label htmlFor="transaction-bank">
          {isEnglish ? "Bank Amount" : "المبلغ البنكي"}<b>*</b>
        </label>
        <input
          id="transaction-bank"
          type="number"
          min="0"
          step="0.01"
          value={form.bank}
          disabled={form.paymentMethod !== "SPLIT"}
          onChange={(e) => update("bank", e.target.value)}
        />
      </div>
      <div className="transaction-payment-total">
        <span>{isEnglish ? "Cash + Bank Total" : "إجمالي النقدي + البنك"}</span>
        <strong>
          {money((Number(form.cash || 0) + Number(form.bank || 0)).toFixed(2))}{" "}
{isEnglish ? "EGP" : "ج.م"}
        </strong>
    <small>
  {cents(form.cash) + cents(form.bank) === cents(total)
    ? isEnglish
      ? "Amounts match the total"
      : "المبالغ متطابقة مع الإجمالي"
    : isEnglish
      ? "The sum must equal the transaction total"
      : "يجب أن يساوي مجموعهما إجمالي العملية"}
</small>
      </div>
    </div>
  );
}

function TransactionModal({
  kind,
  record,
  accounts,
  saving,
  onClose,
  onSave,
}: {
  kind: Kind;
  record: Transaction | null;
  accounts: AccountRecord[];
  saving: boolean;
  onClose: () => void;
  onSave: (form: FormState) => Promise<void>;
}) {
  const { language } = useLanguage();
const isEnglish = language === "en";
const direction = isEnglish ? "ltr" : "rtl";
  const [form, setForm] = useState(() =>
    initialForm(kind, record ?? undefined),
  );
  const [validation, setValidation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const revenue = !isExpense(kind);
  const activeAccounts = accounts.filter((account) => account.IsActive);
  const incomeAccounts = activeAccounts.filter(
    (account) => account.AccountType === "INCOME" && !account.IsGroup,
  );
  const expenseAccounts = activeAccounts.filter(
    (account) => account.AccountType === "EXPENSE",
  );
  const selectedCategory = expenseAccounts.find(
    (account) => account.Id === Number(form.categoryId),
  );
  const subcategories = selectedCategory
    ? expenseAccounts.filter(
        (account) =>
          account.ParentAccountId === selectedCategory.Id && !account.IsGroup,
      )
    : [];
  const categoryHasChildren = subcategories.length > 0;
  const canSelectCategory = (account: AccountRecord) =>
    account.IsGroup
      ? activeAccounts.some((child) => child.ParentAccountId === account.Id)
      : true;

  useEffect(() => {
    // Expenses retain their existing total-driven allocation behavior.
    if (revenue) return;
    if (form.paymentMethod === "CASH")
      setForm((current) => ({ ...current, cash: current.total, bank: "0" }));
    if (form.paymentMethod === "BANK")
      setForm((current) => ({ ...current, cash: "0", bank: current.total }));
  }, [form.paymentMethod, revenue]);

  const updateRevenueAmount = (field: "cash" | "bank", value: string) => {
    setForm((current) => {
      const next = { ...current, [field]: value };
      const cashValue =
        next.paymentMethod === "BANK" ? 0 : calculateExpression(next.cash);
      const bankValue =
        next.paymentMethod === "CASH" ? 0 : calculateExpression(next.bank);
      next.total =
        cashValue !== null && bankValue !== null
          ? (cashValue + bankValue).toFixed(2)
          : "";
      return next;
    });
  };

  // Replace a completed expression with its calculated value when the field loses focus.
  // Example: "10+10+10" becomes "30" while the total remains numeric.
  const normalizeRevenueAmount = (field: "cash" | "bank") => {
    setForm((current) => {
      const expression = current[field].trim();
      if (!expression) return current;

      const calculated = calculateExpression(expression);
      if (calculated === null) return current;

      const normalizedValue = String(Number(calculated.toFixed(2)));
      const next = { ...current, [field]: normalizedValue };
      const cashValue =
        next.paymentMethod === "BANK" ? 0 : calculateExpression(next.cash);
      const bankValue =
        next.paymentMethod === "CASH" ? 0 : calculateExpression(next.bank);

      next.total =
        cashValue !== null && bankValue !== null
          ? (cashValue + bankValue).toFixed(2)
          : "";

      return next;
    });
  };

  const changePaymentMethod = (method: PaymentMethod) => {
    setForm((current) => {
      const next = { ...current, paymentMethod: method };
      if (method === "CASH") next.bank = "0";
      if (method === "BANK") next.cash = "0";
      const cashValue = method === "BANK" ? 0 : calculateExpression(next.cash);
      const bankValue = method === "CASH" ? 0 : calculateExpression(next.bank);
      next.total =
        cashValue !== null && bankValue !== null
          ? (cashValue + bankValue).toFixed(2)
          : "";
      return next;
    });
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const revenueCash = revenue
      ? form.paymentMethod === "BANK" ? 0 : calculateExpression(form.cash)
      : Number(form.cash);
    const revenueBank = revenue
      ? form.paymentMethod === "CASH" ? 0 : calculateExpression(form.bank)
      : Number(form.bank);
    if (!form.date)
      return setValidation(
        isEnglish ? "Transaction date is required." : "تاريخ العملية مطلوب.",
      );

    if (revenue && form.date > today())
      return setValidation(
        isEnglish
          ? "Revenue cannot be recorded with a future date."
          : "لا يمكن تسجيل إيراد بتاريخ مستقبلي.",
      );

    if (revenue) {
      if (revenueCash === null || revenueBank === null)
        return setValidation(
          isEnglish
            ? "Please enter valid amounts. Use numbers and basic arithmetic operators only."
            : "يرجى إدخال مبالغ صحيحة باستخدام الأرقام والعمليات الحسابية الأساسية فقط.",
        );
      if (revenueCash < 0 || revenueBank < 0)
        return setValidation(
          isEnglish ? "Amounts cannot be negative." : "لا يمكن أن تكون المبالغ سالبة.",
        );
    }

    const total = revenue
      ? Number(revenueCash) + Number(revenueBank)
      : Number(form.total);

    if (
      !Number.isFinite(total) ||
      total <= 0 ||
      (!revenue && !/^\d+(\.\d{1,2})?$/.test(form.total))
    )
      return setValidation(
        isEnglish
          ? "Enter a total greater than zero with a maximum of two decimal places."
          : "أدخل إجماليًا أكبر من صفر وبحد أقصى منزلتين عشريتين.",
      );
    if (form.description.length > 500)
      return setValidation(
        isEnglish
          ? "Description must not exceed 500 characters."
          : "الوصف يجب ألا يتجاوز 500 حرف.",
      );
    if (
      !revenue &&
      (cents(form.cash) < 0 ||
        cents(form.bank) < 0 ||
        cents(form.cash) + cents(form.bank) !== cents(total))
    )
      return setValidation(
        isEnglish
          ? "Cash and bank amounts must equal the transaction total."
          : "يجب أن يكون مجموع النقدي والبنك مساويًا للإجمالي.",
      );
    if (revenue) {
      if (
        !form.accountId ||
        !incomeAccounts.some((a) => a.Id === Number(form.accountId))
      )
        return setValidation(
          isEnglish
            ? "Select an active, detailed revenue account."
            : "اختر حساب إيرادات نشطًا وتفصيليًا.",
        );
      if (form.transactionType === "INDIVIDUAL") {
        if (
          form.paymentMethod === "CASH" &&
          (cents(Number(revenueCash)) !== cents(total) || cents(Number(revenueBank)) !== 0)
        )
          return setValidation(
            isEnglish
              ? "Payment method is Cash only; check the amount allocation."
              : "طريقة الدفع نقدي فقط؛ راجع توزيع المبلغ.",
          );
        if (
          form.paymentMethod === "BANK" &&
          (cents(Number(revenueBank)) !== cents(total) || cents(Number(revenueCash)) !== 0)
        )
          return setValidation(
            isEnglish
              ? "Payment method is Bank Transfer only; check the amount allocation."
              : "طريقة الدفع تحويل بنكي فقط؛ راجع توزيع المبلغ.",
          );
        if (
          form.receiptNumber &&
          (!Number.isInteger(Number(form.receiptNumber)) ||
            Number(form.receiptNumber) <= 0)
        )
          return setValidation(
            isEnglish
              ? "The individual receipt number must be a positive integer."
              : "رقم الإيصال الفردي يجب أن يكون رقمًا صحيحًا موجبًا.",
          );
      } else {
        if (form.receiptNumber)
          return setValidation(
            isEnglish
              ? "A batch transaction uses a receipt range, not an individual receipt number."
              : "الإيصال المجمع يستخدم نطاق إيصالات وليس رقم إيصال فردي.",
          );
        const start = Number(form.receiptStart),
          end = Number(form.receiptEnd);
        if (
          (form.receiptStart || form.receiptEnd) &&
          (!Number.isInteger(start) ||
            !Number.isInteger(end) ||
            start <= 0 ||
            end < start)
        )
          return setValidation(
            isEnglish
              ? "Enter a valid start and end for the receipt range."
              : "أدخل بداية ونهاية صحيحتين لنطاق الإيصالات.",
          );
      }
    } else {
      if (!selectedCategory)
        return setValidation(
          isEnglish ? "Select an expense category." : "اختر تصنيف المصروف.",
        );
      if (categoryHasChildren && !form.subcategoryId)
        return setValidation(
          isEnglish ? "Select a subcategory." : "اختر التصنيف الفرعي.",
        );
      if (!categoryHasChildren && selectedCategory.IsGroup)
        return setValidation(
          isEnglish
            ? "This category is a group and has no active detailed account."
            : "هذا التصنيف مجموعة ولا يحتوي على حساب تفصيلي نشط.",
        );
      if (form.receiptNumber.length > 50)
        return setValidation(
          isEnglish
            ? "Receipt number must not exceed 50 characters."
            : "رقم الإيصال يجب ألا يتجاوز 50 حرفًا.",
        );
      if (
        form.paymentMethod === "SPLIT" &&
        (Number(form.cash) <= 0 || Number(form.bank) <= 0)
      )
        return setValidation(
          isEnglish
            ? "For split payments, both cash and bank amounts must be greater than zero."
            : "في حالة الدفع المختلط يجب أن يكون المبلغان النقدي والبنكي أكبر من صفر.",
        );
    }
    setValidation("");
    setSubmitting(true);
    try {
      await onSave(
        revenue
          ? {
              ...form,
              cash: Number(revenueCash).toFixed(2),
              bank: Number(revenueBank).toFixed(2),
              total: total.toFixed(2),
            }
          : form,
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="transaction-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <section
        className="transaction-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="transaction-form-title"
        dir={direction}
      >
        <header className="transaction-modal-header">
          <div>
            <span className="eyebrow">
              {revenue
                ? isEnglish ? "Revenues" : "الإيرادات"
                : isEnglish ? "Expenses" : "المصروفات"}
            </span>
            <h2 id="transaction-form-title">
              {record
                ? isEnglish ? "Edit Transaction" : "تعديل العملية"
                : revenue
                  ? isEnglish ? "Record New Revenue" : "تسجيل إيراد جديد"
                  : isEnglish ? "Record New Expense" : "تسجيل مصروف جديد"}
            </h2>
            <p>
              {isEnglish
                ? "Enter the transaction details accurately. The system will create the accounting journal entry automatically."
                : "أدخل بيانات العملية بدقة، وسيقوم النظام بإنشاء القيد المحاسبي تلقائيًا."}
            </p>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            disabled={saving}
          >
            <X size={20} />
          </button>
        </header>
        <form onSubmit={submit}>
          <div className={`transaction-form-grid ${revenue ? "transaction-revenue-grid" : ""}`}>
            {revenue && (
              <label className="transaction-field revenue-type-field">
                <span>
                  {isEnglish ? "Revenue Type" : "نوع الإيراد"} <b>*</b>
                </span>
                <select
                  value={form.transactionType}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      transactionType: e.target.value as RevenueTransactionType,
                      receiptNumber: "",
                      receiptStart: "",
                      receiptEnd: "",
                    })
                  }
                >
                  <option value="INDIVIDUAL">{isEnglish ? "Individual" : "فردي"}</option>
                  <option value="BATCH">{isEnglish ? "Batch" : "مجمع"}</option>
                </select>
              </label>
            )}
            <label className="transaction-field">
              <span>
                {isEnglish ? "Date" : "التاريخ"} <b>*</b>
              </span>
              <input
                type="date"
                value={form.date}
                max={revenue ? today() : undefined}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </label>
            <label className="transaction-field">
             <span>
  {isEnglish
    ? revenue
      ? "Revenue Account"
      : "Expense Category"
    : revenue
      ? "حساب الإيرادات"
      : "تصنيف المصروف"}{" "}
  <b>*</b>
</span>
              <select
                value={revenue ? form.accountId : form.categoryId}
                onChange={(e) =>
                  setForm({
                    ...form,
                    ...(revenue
                      ? { accountId: e.target.value }
                      : { categoryId: e.target.value, subcategoryId: "" }),
                  })
                }
              >
                <option value="">{isEnglish ? "Select Account" : "اختر الحساب"}</option>
                {(revenue
                  ? incomeAccounts
                  : expenseAccounts.filter(
                      (a) =>
                        !(a.IsGroup && a.ParentAccountId === null) &&
                        canSelectCategory(a),
                    )
                ).map((a) => (
                  <option key={a.Id} value={a.Id}>
                    {a.AccountCode} — {a.AccountName}
                  </option>
                ))}
              </select>
            </label>
            {!revenue && categoryHasChildren && (
  <label className="transaction-field">
    <span>
      {isEnglish ? "Subcategory" : "التصنيف الفرعي"} <b>*</b>
    </span>

    <select
      value={form.subcategoryId}
      onChange={(e) =>
        setForm({ ...form, subcategoryId: e.target.value })
      }
    >
      <option value="">
        {isEnglish ? "Select Subcategory" : "اختر التصنيف الفرعي"}
      </option>

      {subcategories.map((a) => (
        <option key={a.Id} value={a.Id}>
          {a.AccountCode} — {a.AccountName}
        </option>
      ))}
    </select>
  </label>
)}
               <label className="transaction-field">
                <span>
                  {isEnglish ? "Payment Method" : "طريقة الدفع"} <b>*</b>
                </span>
                <select
                  value={form.paymentMethod}
                  onChange={(e) => {
                    const method = e.target.value as PaymentMethod;
                    if (revenue) {
                      changePaymentMethod(method);
                      return;
                    }
                    const totalCents = cents(form.total);
                    const cashCents =
                      method === "BANK"
                        ? 0
                        : method === "CASH"
                          ? totalCents
                          : Math.min(cents(form.cash), totalCents);
                    setForm({
                      ...form,
                      paymentMethod: method,
                      cash: (cashCents / 100).toFixed(2),
                      bank: ((totalCents - cashCents) / 100).toFixed(2),
                    });
                  }}
                >
                  <option value="CASH">{isEnglish ? "Cash" : "نقدي"}</option>
                  <option value="BANK">{isEnglish ? "Bank Transfer" : "تحويل بنكي"}</option>
                  <option value="SPLIT">{isEnglish ? "Cash + Bank" : "نقدي + بنك"}</option>
                </select>
              </label>
            {revenue && (
              <>
                <label className="transaction-field">
                  <span>{isEnglish ? "Cash Amount" : "المبلغ النقدي"} <b>*</b></span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={form.cash}
                    disabled={form.paymentMethod === "BANK"}
                    autoFocus={form.paymentMethod === "CASH"}
                    aria-label={isEnglish ? "Cash Amount" : "المبلغ النقدي"}
                    className={
                      form.paymentMethod === "BANK"
                        ? "transaction-amount-input is-disabled"
                        : "transaction-amount-input is-enabled"
                    }
                    style={
                      form.paymentMethod === "BANK"
                        ? { opacity: 0.55, cursor: "not-allowed" }
                        : {
                            opacity: 1,
                            cursor: "text",
                            backgroundColor: "#ffffff",
                            borderColor: "#9b82c4",
                            color: "#554a61",
                          }
                    }
                    placeholder="0.00"
                    onChange={(e) => updateRevenueAmount("cash", e.target.value)}
                    onBlur={() => normalizeRevenueAmount("cash")}
                  />
                </label>
                <label className="transaction-field">
                  <span>{isEnglish ? "Bank Amount" : "المبلغ البنكي"} <b>*</b></span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={form.bank}
                    disabled={form.paymentMethod === "CASH"}
                    aria-label={isEnglish ? "Bank Amount" : "المبلغ البنكي"}
                    className={
                      form.paymentMethod === "CASH"
                        ? "transaction-amount-input is-disabled"
                        : "transaction-amount-input is-enabled"
                    }
                    style={
                      form.paymentMethod === "CASH"
                        ? { opacity: 0.55, cursor: "not-allowed" }
                        : {
                            opacity: 1,
                            cursor: "text",
                            backgroundColor: "#ffffff",
                            borderColor: "#9b82c4",
                            color: "#554a61",
                          }
                    }
                    placeholder="0.00"
                    onChange={(e) => updateRevenueAmount("bank", e.target.value)}
                    onBlur={() => normalizeRevenueAmount("bank")}
                  />
                </label>
              </>
            )}
            {!revenue && (
              <label className="transaction-field">
                <span>
                  {isEnglish ? "Total Amount (EGP)" : "إجمالي المبلغ (ج.م)"} <b>*</b>
                </span>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.total}
                  onChange={(e) => {
                    const totalValue = e.target.value;
                    setForm((current) => ({
                      ...current,
                      total: totalValue,
                      ...(current.paymentMethod === "CASH"
                        ? { cash: totalValue, bank: "0" }
                        : {}),
                      ...(current.paymentMethod === "BANK"
                        ? { cash: "0", bank: totalValue }
                        : {}),
                      ...(current.paymentMethod === "SPLIT"
                        ? {
                            bank: (
                              Math.max(0, cents(totalValue) - cents(current.cash)) / 100
                            ).toFixed(2),
                          }
                        : {}),
                    }));
                  }}
                  placeholder="0.00"
                />
              </label>
            )}
         
            {revenue && form.transactionType === "INDIVIDUAL" && (
              <label className="transaction-field">
                <span>
                  رقم الإيصال <small>(اختياري)</small>
                </span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.receiptNumber}
                  onChange={(e) =>
                    setForm({ ...form, receiptNumber: e.target.value })
                  }
                />
              </label>
            )}
            {revenue && form.transactionType === "BATCH" && (
              <>
                <label className="transaction-field">
                  <span>{isEnglish ? "Receipt Range Start" : "بداية نطاق الإيصالات"}</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.receiptStart}
                    onChange={(e) =>
                      setForm({ ...form, receiptStart: e.target.value })
                    }
                  />
                </label>
                <label className="transaction-field">
                  <span>{isEnglish ? "Receipt Range End" : "نهاية نطاق الإيصالات"}</span>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.receiptEnd}
                    onChange={(e) =>
                      setForm({ ...form, receiptEnd: e.target.value })
                    }
                  />
                </label>
              </>
            )}
            {!revenue && (
              <label className="transaction-field">
                <span>{isEnglish ? "Receipt Number" : "رقم الإيصال"}</span>
                <input
                  maxLength={50}
                  value={form.receiptNumber}
                  onChange={(e) =>
                    setForm({ ...form, receiptNumber: e.target.value })
                  }
                />
              </label>
            )}
            <label className="transaction-field transaction-field-full">
              <span>{isEnglish ? "Description" : "الوصف"}</span>
              <textarea
                rows={3}
                maxLength={500}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder={isEnglish ? "Enter a brief transaction description..." : "اكتب وصفًا مختصرًا للعملية..."}
              />
              <small>{form.description.length}/500</small>
            </label>
            {revenue && (
              <div className="transaction-revenue-total transaction-field-full">
                <span>{isEnglish ? "Total Amount" : "إجمالي المبلغ"}</span>
                <strong>
                  {money(form.total || 0)} {isEnglish ? "EGP" : "ج.م"}
                </strong>
              </div>
            )}
          </div>
          {!revenue && form.paymentMethod === "SPLIT" && (
            <PaymentFields form={form} setForm={setForm} revenue={false} />
          )}
          {validation && <p className="transaction-validation">{validation}</p>}
          <footer className="transaction-modal-actions">
                <button
              type="submit"
              className="button button-primary"
              disabled={submitting || saving}
            >
              {submitting || saving
                ? isEnglish ? "Saving..." : "جارٍ الحفظ..."
                : record
                  ? isEnglish ? "Save Changes" : "حفظ التعديلات"
                  : isEnglish ? "Save Transaction" : "حفظ العملية"}
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={onClose}
              disabled={submitting || saving}
            >
              {isEnglish ? "Cancel" : "إلغاء"}
            </button>        
          </footer>
        </form>
      </section>
    </div>
  );
}

function JournalHistory({ entries }: { entries?: JournalEntry[] }) {
    const { language } = useLanguage();
  const isEnglish = language === "en";
  if (!entries?.length)
    return (
      <p className="transaction-muted">
        {isEnglish
          ? "No accounting journal history is available for this transaction."
          : "لا يوجد سجل قيود محاسبية متاح لهذه العملية."}
      </p>
    );
  return (
    <div className="transaction-journal-list">
      {entries.map((entry, index) => (
        <article className="transaction-journal-entry" key={entry.Id ?? index}>
          <strong>
            {isEnglish ? "Journal Entry" : "قيد محاسبي"}{" "}
            {entry.EntryNumber
              ? `#${entry.EntryNumber}`
              : `#${entry.Id ?? index + 1}`}
          </strong>
     {entry.TransactionDate && (
  <span>{dateLabel(entry.TransactionDate, getCurrentLocale())}</span>
)}

{entry.Lines?.length ? (
  <div className="transaction-journal-lines">
    {entry.Lines.map((line, lineIndex) => (
      <div key={line.Id ?? lineIndex}>
        <span>
          {line.AccountName ??
            `${isEnglish ? "Account" : "حساب"} ${line.AccountId ?? ""}`}
        </span>

        <span>
          {isEnglish ? "Debtor" : "مدين"}:{" "}
          {money(line.Debit as string | number, getCurrentLocale())}
          {" — "}
          {isEnglish ? "Creditor" : "دائن"}:{" "}
          {money(line.Credit as string | number, getCurrentLocale())}
        </span>
      </div>
    ))}
  </div>
) : null}
        </article>
      ))}
    </div>
  );
}

export default function TransactionsPage({ kind }: { kind: Kind }) {
  const { language } = useLanguage();

  const isEnglish = language === "en";
  const direction = isEnglish ? "ltr" : "rtl";
  const dateLocale = isEnglish ? "en-US" : "ar-EG";
  const expense = isExpense(kind);
  const [items, setItems] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  });
  const [loading, setLoading] = useState(true);
  const [accountsLoading, setAccountsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [accountFilter, setAccountFilter] = useState("");
  const [subcategoryFilter, setSubcategoryFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [details, setDetails] = useState<Transaction | null>(null);
  const [saving, setSaving] = useState(false);
  const title = expense
    ? isEnglish ? "Expenses" : "المصروفات"
    : isEnglish ? "Revenues" : "الإيرادات";

  const loadAccounts = useCallback(async () => {
    setAccountsLoading(true);
    try {
      setAccounts(await getAccounts());
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : isEnglish ? "Failed to load the chart of accounts" : "تعذر تحميل دليل الحسابات",
      );
    } finally {
      setAccountsLoading(false);
    }
  }, []);

  const loadItems = useCallback(
    async (targetPage = page) => {
      setLoading(true);
      try {
        const filters = {
          page: targetPage,
          limit: 20,
          sortOrder: "desc" as const,
          ...(dateFrom ? { dateFrom } : {}),
          ...(dateTo ? { dateTo } : {}),
          ...(accountFilter
            ? expense
              ? { categoryId: Number(accountFilter) }
              : { accountId: Number(accountFilter) }
            : {}),
          ...(expense && subcategoryFilter
            ? { subcategoryId: Number(subcategoryFilter) }
            : {}),
          ...(expense && paymentFilter
            ? { paymentMethod: paymentFilter as PaymentMethod }
            : {}),
          ...(!expense && typeFilter
            ? { transactionType: typeFilter as RevenueTransactionType }
            : {}),
        };
        const result = expense
          ? await getExpenses(filters)
          : await getRevenues(filters);
        setItems(result.data);
        setMeta(result.meta);
        setPage(result.meta.page);
      } catch (error) {
        toast.error(
          error instanceof Error
            ? error.message
            : isEnglish ? `Failed to load ${title.toLowerCase()}` : `تعذر تحميل ${title}`,
        );
      } finally {
        setLoading(false);
      }
    },
    [
      page,
      dateFrom,
      dateTo,
      accountFilter,
      subcategoryFilter,
      paymentFilter,
      typeFilter,
      expense,
      title,
    ],
  );

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);
  useEffect(() => {
    void loadItems(1);
  }, [
    dateFrom,
    dateTo,
    accountFilter,
    subcategoryFilter,
    paymentFilter,
    typeFilter,
    expense,
  ]); // eslint-disable-line react-hooks/exhaustive-deps

  const visibleItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return items;
    return items.filter((item) => {
      const accountName = expense
        ? (item as ExpenseRecord).Category?.AccountName
        : (item as RevenueRecord).Account?.AccountName;
      return [
        String(item.Id),
        item.Description ?? "",
        accountName ?? "",
        String(item.TotalAmount),
        expense
          ? ((item as ExpenseRecord).ReceiptNumber ?? "")
          : String((item as RevenueRecord).ReceiptNumber ?? ""),
      ].some((value) => value.toLocaleLowerCase().includes(query));
    });
  }, [items, search, expense]);

  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };
  const openEdit = async (item: Transaction) => {
    try {
      const full = expense
        ? await getExpense(item.Id)
        : await getRevenue(item.Id);
      setEditing(full);
      setModalOpen(true);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : isEnglish ? "Failed to load transaction" : "تعذر تحميل العملية",
      );
    }
  };
  const openDetails = async (item: Transaction) => {
    try {
      setDetails(
        expense ? await getExpense(item.Id) : await getRevenue(item.Id),
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : isEnglish ? "Failed to load transaction details" : "تعذر تحميل التفاصيل",
      );
    }
  };
  const save = async (form: FormState) => {
    setSaving(true);
    try {
      if (expense) {
        const body = {
          TransactionDate: form.date,
          CategoryId: Number(form.categoryId),
          SubcategoryId: form.subcategoryId ? Number(form.subcategoryId) : null,
          Description: form.description.trim() || null,
          ReceiptNumber: form.receiptNumber.trim() || null,
          TotalAmount: Number(form.total),
          PaymentMethod: form.paymentMethod,
          CashAmount: Number(form.cash),
          BankAmount: Number(form.bank),
        };
        if (editing) await updateExpense(editing.Id, body);
        else await createExpense(body);
      } else {
        const body = {
          TransactionType: form.transactionType,
          AccountId: Number(form.accountId),
          TransactionDate: form.date,
          Description: form.description.trim() || null,
          TotalAmount: Number(form.total),
          CashAmount: Number(form.cash),
          BankAmount: Number(form.bank),
          ...(form.transactionType === "INDIVIDUAL"
            ? {
                ReceiptNumber: form.receiptNumber
                  ? Number(form.receiptNumber)
                  : null,
                ReceiptRangeStart: null,
                ReceiptRangeEnd: null,
              }
            : {
                ReceiptNumber: null,
                ...(form.receiptStart && form.receiptEnd
                  ? {
                      ReceiptRangeStart: Number(form.receiptStart),
                      ReceiptRangeEnd: Number(form.receiptEnd),
                    }
                  : { ReceiptRangeStart: null, ReceiptRangeEnd: null }),
              }),
        };
        if (editing) await updateRevenue(editing.Id, body);
        else await createRevenue(body);
      }
      toast.success(
        isEnglish
          ? editing ? "Transaction updated successfully" : "Transaction recorded successfully"
          : editing ? "تم تحديث العملية بنجاح" : "تم تسجيل العملية بنجاح",
      );
      setModalOpen(false);
      setEditing(null);
      await loadItems(1);
    } catch (error) {
      if (!expense && error instanceof ApiError && error.status === 409) {
        toast.error(
          isEnglish
            ? "The receipt number or range is already in use or overlaps with another receipt/range."
            : "رقم الإيصال أو نطاق الإيصالات مستخدم بالفعل أو يتداخل مع إيصال/نطاق آخر.",
        );
      } else {
        toast.error(
          error instanceof Error
            ? error.message
            : isEnglish ? "Failed to save transaction" : "تعذر حفظ العملية",
        );
      }
    } finally {
      setSaving(false);
    }
  };
  const remove = async (item: Transaction) => {
    const label = `#${item.Id}`;
    if (
      !window.confirm(
        isEnglish
          ? `Do you want to cancel this ${expense ? "expense" : "revenue"} ${label}? The accounting history will be retained and the journal entry will be reversed automatically.`
          : `هل تريد إلغاء ${expense ? "المصروف" : "الإيراد"} ${label}؟ سيتم الاحتفاظ بالسجل المحاسبي وعكس القيد تلقائيًا.`,
      )
    )
      return;
    try {
      if (expense) await deleteExpense(item.Id);
      else await deleteRevenue(item.Id);
      toast.success(
        isEnglish ? "Transaction cancelled successfully." : "تم إلغاء العملية بنجاح.",
      );
      await loadItems(page);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : isEnglish ? "Failed to cancel transaction" : "تعذر إلغاء العملية",
      );
    }
  };

  const accountOptions = accounts.filter(
    (a) =>
      a.IsActive &&
      (expense
        ? a.AccountType === "EXPENSE"
        : a.AccountType === "INCOME" && !a.IsGroup),
  );
  const subcategoryOptions = accounts.filter(
    (a) =>
      a.IsActive &&
      a.AccountType === "EXPENSE" &&
      !a.IsGroup &&
      a.ParentAccountId !== null &&
      (!accountFilter || a.ParentAccountId === Number(accountFilter)),
  );
  const detailAccount = details
    ? expense
      ? (details as ExpenseRecord).Category
      : (details as RevenueRecord).Account
    : undefined;

  return (
    <>
      <PageTitle
        eyebrow={isEnglish ? "Finance Management" : "الإدارة المالية"}
        title={title}
        description={
          expense
            ? isEnglish
              ? "Record and track expenses linked to the chart of accounts."
              : "تسجيل ومتابعة المصروفات وربطها بدليل الحسابات."
            : isEnglish
              ? "Record and track revenues and receipts."
              : "تسجيل ومتابعة الإيرادات والإيصالات."
        }
        action={
          <button className="button button-primary" onClick={openCreate}>
            <Plus size={16} /> {expense
              ? isEnglish ? "Add Expense" : "إضافة مصروف"
              : isEnglish ? "Record Revenue" : "تسجيل إيراد"}
          </button>
        }
      />
      <section className="transaction-summary-row">
        <article className="transaction-summary-card">
          <span style={{ fontSize: 17, fontWeight: 'bold' }}>
            {expense
              ? isEnglish ? "Expenses on This Page" : "عدد المصروفات بالصفحة"
              : isEnglish ? "Revenues on This Page" : "عدد الإيرادات بالصفحة"}
          </span>
          <strong>{items.length}</strong>
        </article>
        <article className="transaction-summary-card">
          <span style={{ fontSize: 17, fontWeight: "bold" }}>{isEnglish ? "Total Results" : "إجمالي النتائج"}</span>
          <strong>{meta.total}</strong>
        </article>
        <article className="transaction-summary-card">
          <span style={{ fontSize: 17, fontWeight: "bold" }}>{isEnglish ? "Current Page" : "الصفحة الحالية"}</span>
          <strong>
            {meta.page} / {Math.max(meta.totalPages, 1)}
          </strong>
        </article>
      </section>
      <section className="filter-panel transaction-filter-panel">
        <div
          className="transaction-filter-grid"
          dir="ltr"
          style={{
            display: "grid",
            gridTemplateColumns: expense
              ? "minmax(240px, 1.5fr) repeat(2, minmax(135px, 0.85fr)) repeat(3, minmax(145px, 1fr)) minmax(120px, 0.8fr)"
              : "minmax(260px, 1.6fr) repeat(2, minmax(145px, 0.9fr)) minmax(170px, 1fr) minmax(145px, 0.9fr) minmax(120px, 0.8fr)",
            alignItems: "center",
          }}
        >
          <label
            className="transaction-filter-search"
            dir="ltr"
            style={{ textAlign: "left", justifyContent: "flex-start" }}
          >
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isEnglish ? "Search current results..." : "ابحث في النتائج الحالية..."}
              style={{ direction: "ltr", textAlign: "left" }}
            />
          </label>
          <label>
            <CalendarDays size={15} />
            <input
              aria-label={isEnglish ? "From Date" : "من تاريخ"}
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => setDateFrom(e.target.value)}
            />
          </label>
          <label>
            <CalendarDays size={15} />
            <input
              aria-label={isEnglish ? "To Date" : "إلى تاريخ"}
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => setDateTo(e.target.value)}
            />
          </label>
          <select
            aria-label={
              expense
                ? isEnglish ? "Filter by Category" : "تصفية حسب التصنيف"
                : isEnglish ? "Filter by Revenue Account" : "تصفية حسب حساب الإيرادات"
            }
            value={accountFilter}
            onChange={(e) => {
              setAccountFilter(e.target.value);
              if (expense) setSubcategoryFilter("");
            }}
          >
            <option value="">{isEnglish ? "Accounts" : "الحسابات"}</option>
            {accountOptions.map((a) => (
              <option key={a.Id} value={a.Id}>
                {a.AccountCode} — {a.AccountName}
              </option>
            ))}
          </select>
          {expense && (
            <select
              aria-label={isEnglish ? "Filter by Subcategory" : "تصفية حسب التصنيف الفرعي"}
              value={subcategoryFilter}
              onChange={(e) => setSubcategoryFilter(e.target.value)}
            >
              <option value="">{isEnglish ? "Subcategories" : "التصنيفات الفرعية"}</option>
              {subcategoryOptions.map((a) => (
                <option key={a.Id} value={a.Id}>
                  {a.AccountCode} — {a.AccountName}
                </option>
              ))}
            </select>
          )}
          {expense ? (
            <select
              aria-label={isEnglish ? "Payment Method" : "طريقة الدفع"}
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
            >
              <option value="">{isEnglish ? "Payment Methods" : "طرق الدفع"}</option>
              <option value="CASH">{isEnglish ? "Cash" : "نقدي"}</option>
              <option value="BANK">{isEnglish ? "Bank" : "بنكي"}</option>
              <option value="SPLIT">{isEnglish ? "Split" : "مختلط"}</option>
            </select>
          ) : (
            <select
              aria-label={isEnglish ? "Revenue Type" : "نوع الإيراد"}
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="">{isEnglish ? "Types" : "الأنواع"}</option>
              <option value="INDIVIDUAL">{isEnglish ? "Individual" : "فردي"}</option>
              <option value="BATCH">{isEnglish ? "Batch" : "مجمع"}</option>
            </select>
          )}
          <button
            className="button button-secondary"
            type="button"
            onClick={() => {
              setSearch("");
              setDateFrom("");
              setDateTo("");
              setAccountFilter("");
              setSubcategoryFilter("");
              setPaymentFilter("");
              setTypeFilter("");
            }}
          >
            <RefreshCw size={15} /> {isEnglish ? "Reset Filters" : "إعادة ضبط"}
          </button>
        </div>
      </section>
      <section className="members-section">
        <div className="list-heading">
          <div>
<h2>
  {isEnglish
    ? `${expense ? "Expenses" : "Revenues"} Log`
    : `سجل ${title}`}
</h2>
            <p style={{ fontSize: 12 }}>
  {meta.total} {isEnglish ? "Transactions Recorded" : "عملية مسجلة"}
</p>
          </div>
          <button
            className="text-link"
            type="button"
            onClick={() => void loadItems(page)}
          >
            <RefreshCw size={14} /> {isEnglish ? "Refresh" : "تحديث"}
          </button>
        </div>
        <div className="panel transaction-table-panel">
          {loading ? (
            <div className="empty-state">{isEnglish ? "Loading data..." : "جاري تحميل البيانات..."}</div>
          ) : visibleItems.length === 0 ? (
            <div className="empty-state">
              {isEnglish
                ? "No transactions match the current filters."
                : "لا توجد عمليات مطابقة للفلاتر الحالية."}
            </div>
          ) : (
            <div className="table-scroll" dir={direction}>
              <table
                className="transaction-table"
                style={{
                  width: "100%",
                  minWidth: expense ? "1120px" : "1180px",
                  tableLayout: "fixed",
                  borderCollapse: "collapse",
                }}
              >
                <colgroup>
                  <col style={{ width: "6%" }} />
                  <col style={{ width: "9%" }} />
                  <col style={{ width: "16%" }} />
                  <col style={{ width: "13%" }} />
                  <col style={{ width: "9%" }} />
                  <col style={{ width: "9%" }} />
                  <col style={{ width: "9%" }} />
                  <col style={{ width: "20%" }} />
                  <col style={{ width: "9%" }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>{isEnglish ? "No." : "رقم"}</th>
                    <th>{isEnglish ? "Date" : "التاريخ"}</th>
                    <th>{expense
                      ? isEnglish ? "Category" : "التصنيف"
                      : isEnglish ? "Revenue Account" : "حساب الإيراد"}</th>
                    {expense ? (
                      <th>{isEnglish ? "Payment Method" : "طريقة الدفع"}</th>
                    ) : (
                      <th>{isEnglish ? "Type / Receipts" : "النوع / الإيصالات"}</th>
                    )}
                    <th>{isEnglish ? "Total" : "الإجمالي"}</th>
                    <th>{isEnglish ? "Cash" : "نقدي"}</th>
                    <th>{isEnglish ? "Bank" : "بنكي"}</th>
                    <th>{isEnglish ? "Description" : "الوصف"}</th>
                    <th>{isEnglish ? "Actions" : "إجراءات"}</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleItems.map((item) => {
                    const exp = item as ExpenseRecord;
                    const rev = item as RevenueRecord;
                    const account = expense ? exp.Category : rev.Account;
                    return (
                      <tr key={item.Id}>
                        <td className="id-cell">#{item.Id}</td>
                        <td>{dateLabel(item.TransactionDate, dateLocale)}</td>
                        <td>
                          <strong>{account?.AccountName ?? "—"}</strong>
                          {/* <small className="transaction-code">
                            {account?.AccountCode ?? ""}
                          </small> */}
                          <small className="transaction-code">
  {rev.ReceiptCount != null
    ? isEnglish
      ? `${rev.ReceiptCount} ${
          rev.ReceiptCount === 1 ? "Receipt" : "Receipts"
        }`
      : `${rev.ReceiptCount} إيصال`
    : rev.ReceiptNumber
      ? isEnglish
        ? `Receipt #${rev.ReceiptNumber}`
        : `إيصال رقم ${rev.ReceiptNumber}`
      : "—"}
</small>
                          {expense && exp.Subcategory?.AccountName && (
                            <small className="transaction-subcategory">
                              {exp.Subcategory.AccountName}
                            </small>
                          )}
                        </td>
                        <td>
                          {expense ? (
                            exp.PaymentMethod === "CASH" ? (
                              isEnglish ? "Cash" : "نقدي"
                            ) : exp.PaymentMethod === "BANK" ? (
                              isEnglish ? "Bank" : "بنكي"
                            ) : (
                              isEnglish ? "Split" : "مختلط"
                            )
                          ) : (
                            <>
                              {rev.TransactionType === "INDIVIDUAL"
                                ? isEnglish ? "Individual" : "فردي"
                                : isEnglish ? "Batch" : "مجمع"}
                          <small className="transaction-code">
  {rev.ReceiptCount != null
    ? isEnglish
      ? `${rev.ReceiptCount} ${
          rev.ReceiptCount === 1 ? "Receipt" : "Receipts"
        }`
      : `${rev.ReceiptCount} إيصال`
    : rev.ReceiptNumber
      ? isEnglish
        ? `Receipt #${rev.ReceiptNumber}`
        : `إيصال رقم ${rev.ReceiptNumber}`
      : "—"}
</small>
                            </>
                          )}
                        </td>
                        <td className="amount-cell">
                          {money(item.TotalAmount, dateLocale)} {isEnglish ? "EGP" : "ج.م"}
                        </td>
                        <td>{money(item.CashAmount, dateLocale)}</td>
                        <td>{money(item.BankAmount, dateLocale)}</td>
                        <td className="transaction-description">
                          {item.Description || "—"}
                        </td>
                        <td>
                          <div className="transaction-actions">
                            <button
                              title={isEnglish ? "Details" : "التفاصيل"}
                              onClick={() => void openDetails(item)}
                            >
                              <Eye size={17} />
                            </button>
                            <button
                              title={isEnglish ? "Edit" : "تعديل"}
                              onClick={() => void openEdit(item)}
                            >
                              <Pencil size={17} />
                            </button>
                            <button
                              title={isEnglish ? "Cancel Transaction" : "إلغاء العملية"}
                              className="danger"
                              onClick={() => void remove(item)}
                            >
                              <Trash2 size={17} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="transaction-pagination">
           <span>
    {isEnglish
      ? `Page ${meta.page} of ${meta.totalPages}`
      : `صفحة ${meta.page} من ${meta.totalPages}`}
  </span>
          {/* <span>
            عرض {items.length} من {meta.total}
          </span> */}
          <div>
            <button
              disabled={!meta.hasPreviousPage || loading}
              onClick={() => void loadItems(page - 1)}
              aria-label={isEnglish ? "Previous page" : "الصفحة السابقة"}
            >
              <ChevronRight size={17} />
            </button>
            <strong>
              {meta.page} / {Math.max(meta.totalPages, 1)}
            </strong>
            <button
              disabled={!meta.hasNextPage || loading}
              onClick={() => void loadItems(page + 1)}
              aria-label={isEnglish ? "Next page" : "الصفحة التالية"}
            >
              <ChevronLeft size={17} />
            </button>
          </div>
        </div>
      </section>

      {modalOpen && (
        <TransactionModal
          kind={kind}
          record={editing}
          accounts={accounts}
          saving={saving || accountsLoading}
          onClose={() => {
            if (!saving) {
              setModalOpen(false);
              setEditing(null);
            }
          }}
          onSave={save}
        />
      )}
      {details && (
        <div
          className="transaction-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDetails(null);
          }}
        >
          <section
            className="transaction-modal transaction-details-modal"
            role="dialog"
            aria-modal="true"
            dir={direction}
          >
            <header className="transaction-modal-header">
              <div>
              <span className="eyebrow">
  {isEnglish ? "Transaction Details" : "تفاصيل العملية"} #{details.Id}
</span>
                <h2>{expense ? "تفاصيل المصروف" : "تفاصيل الإيراد"}</h2>
              </div>
              <button className="icon-button" onClick={() => setDetails(null)}>
                <X size={20} />
              </button>
            </header>
            <div className="transaction-details-grid">
              <div>
                <span>التاريخ</span>
                <strong>{dateLabel(details.TransactionDate, dateLocale)}</strong>
              </div>
              <div>
                <span>الحساب</span>
                <strong>{detailAccount?.AccountName ?? "—"}</strong>
              </div>
              {expense && (
                <div>
                  <span>التصنيف الفرعي</span>
                  <strong>
                    {(details as ExpenseRecord).Subcategory?.AccountName ?? "—"}
                  </strong>
                </div>
              )}
              <div>
                <span>الإجمالي</span>
                <strong>{money(details.TotalAmount, dateLocale)} ج.م</strong>
              </div>
              <div>
                <span>نقدي</span>
                <strong>{money(details.CashAmount, dateLocale)} ج.م</strong>
              </div>
              <div>
                <span>بنكي</span>
                <strong>{money(details.BankAmount, dateLocale)} ج.م</strong>
              </div>
              <div>
                <span>{isEnglish ? "Description" : "الوصف"}</span>
                <strong>{details.Description || "—"}</strong>
              </div>
              {expense ? (
                <div>
                  <span>{isEnglish ? "Receipt Number" : "رقم الإيصال"}</span>
                  <strong>
                    {(details as ExpenseRecord).ReceiptNumber || "—"}
                  </strong>
                </div>
              ) : (
                <div>
                  <span>الإيصالات</span>
                  <strong>
                    {(details as RevenueRecord).ReceiptCount ??
                      (details as RevenueRecord).ReceiptNumber ??
                      "—"}
                  </strong>
                </div>
              )}
            </div>
            <h3 className="transaction-history-title">السجل المحاسبي</h3>
            <JournalHistory entries={details.JournalEntries} />
            <footer className="transaction-modal-actions">
              <button
                className="button button-secondary"
                onClick={() => setDetails(null)}
              >
                {isEnglish ? "Close" : "إغلاق"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}


