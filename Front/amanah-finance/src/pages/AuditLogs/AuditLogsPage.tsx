import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Eye, Search, SlidersHorizontal, X, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import PageTitle from "../../components/common/PageTitle";
import {
  getAuditLogs,
  getAuditLog,
  type AuditLogRecord,
  type AuditLogQuery,
} from "../../services/api/auditLogsApi";
import type { PaginationMeta } from "../../services/api/paymentsApi";
import { useLanguage } from "../../context/LanguageContext";
import {
  getOrganizations,
  type AdminOrganization,
} from "../../services/api/adminApi";
const emptyMeta: PaginationMeta = {
  total: 0,
  page: 1,
  limit: 10,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

const hiddenAuditFields = new Set([
  "Id",
  "MemberId",
  "CommitmentId",
  "PreviousCommitmentId",
  "UserId",
]);

function formatDate(value: string, locale: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getAuditFieldLabel(key: string, isEnglish: boolean) {
  const labels: Record<string, { ar: string; en: string }> = {
    MemberId: { ar: "رقم العضو", en: "Member ID" },
    CommitmentId: { ar: "رقم الالتزام", en: "Commitment ID" },
    PreviousCommitmentId: { ar: "رقم الالتزام السابق", en: "Previous Commitment ID" },
    PreviousMonthlyAmount: { ar: "قيمة الالتزام السابقة", en: "Previous Commitment Amount" },
    PreviousEffectiveFrom: { ar: "بداية الالتزام السابقة", en: "Previous Effective From" },
    PreviousEffectiveTo: { ar: "نهاية الالتزام السابقة", en: "Previous Effective To" },
    MonthlyAmount: { ar: "قيمة الالتزام الشهري", en: "Monthly Amount" },
    AmountPerPeriod: { ar: "قيمة الالتزام لكل فترة", en: "Amount Per Period" },
    EffectiveFrom: { ar: "بداية الالتزام", en: "Effective From" },
    EffectiveTo: { ar: "نهاية الالتزام", en: "Effective To" },
    ReceiptNumber: { ar: "رقم الإيصال", en: "Receipt Number" },
    Amount: { ar: "المبلغ", en: "Amount" },
    PaymentDate: { ar: "تاريخ الدفع", en: "Payment Date" },
    PaymentMethod: { ar: "طريقة الدفع", en: "Payment Method" },
    Notes: { ar: "ملاحظات", en: "Notes" },
    Status: { ar: "الحالة", en: "Status" },
    Name: { ar: "اسم العضو", en: "Member Name" },
    FullName: { ar: "اسم العضو", en: "Full Name" },
    Phone: { ar: "رقم الهاتف", en: "Phone Number" },
    JoiningDate: { ar: "تاريخ الانضمام", en: "Joining Date" },
    Address: { ar: "العنوان", en: "Address" },
    Email: { ar: "البريد الإلكتروني", en: "Email" },
    Allocations: { ar: "توزيع الدفعة", en: "Payment Allocations" },
    IsClosed: { ar: "حالة العضوية", en: "Membership Status" },
    ClosedAt: { ar: "تاريخ الإغلاق", en: "Closed At" },
    ClosedBy: { ar: "تم الإغلاق بواسطة", en: "Closed By" },
    Frequency: { ar: "دورية الالتزام", en: "Commitment Frequency" },
  };

  return labels[key]
    ? labels[key][isEnglish ? "en" : "ar"]
    : key
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2");
}

function parseAuditValues(value: string | null): Record<string, unknown> | null {
  if (!value) return null;

  try {
    const parsed: unknown = JSON.parse(value);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return { Value: parsed };
  } catch {
    return { Value: value };
  }
}

function formatAuditDate(value: string, locale: string, includeTime = false) {
  const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    ...(includeTime ? { hour: "numeric", minute: "2-digit" } : {}),
  }).format(date);
}

function formatAuditMonth(value: string, locale: string) {
  const match = value.match(/^(\d{4})-(\d{2})/);
  const date = match
    ? new Date(Number(match[1]), Number(match[2]) - 1, 1)
    : new Date(value);

  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(date);
}

function formatAuditFieldValue(
  key: string,
  value: unknown,
  isEnglish: boolean,
): ReactNode {
  const locale = isEnglish ? "en-US" : "ar-EG";
  const currency = isEnglish ? "EGP" : "ج.م";
  const separator = isEnglish ? ", " : "، ";

  if (value === null || value === undefined || value === "") {
    return key === "EffectiveTo" ? (isEnglish ? "Ongoing" : "مستمر") : "—";
  }

  if (typeof value === "boolean") {
    return value ? (isEnglish ? "Yes" : "نعم") : isEnglish ? "No" : "لا";
  }

  if (Array.isArray(value)) {
    if (key === "Allocations") {
      return (
        <div className="audit-allocation-list">
          {value.map((item, index) => {
            const allocation = item as Record<string, unknown>;
            const month = allocation.PeriodMonth;
            const amount = Number(allocation.AllocatedAmount ?? 0);

            return (
              <div className="audit-allocation-item" key={index}>
                <span>
                  {typeof month === "string"
                    ? formatAuditMonth(month, locale)
                    : isEnglish
                      ? `Period ${index + 1}`
                      : `الفترة ${index + 1}`}
                </span>
                <strong>
                  {Number.isFinite(amount)
                    ? `${amount.toLocaleString(locale)} ${currency}`
                    : "—"}
                </strong>
              </div>
            );
          })}
        </div>
      );
    }

    return value.length ? value.map(String).join(separator) : "—";
  }

  if (typeof value === "string") {
    if (/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value)) {
      return formatAuditDate(value, locale);
    }

    if (key.toLowerCase().includes("amount")) {
      const amount = Number(value);
      if (Number.isFinite(amount)) return `${amount.toLocaleString(locale)} ${currency}`;
    }
  }

  if (typeof value === "number" && key.toLowerCase().includes("amount")) {
    return `${value.toLocaleString(locale)} ${currency}`;
  }

  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(
        ([nestedKey, nestedValue]) =>
          `${getAuditFieldLabel(nestedKey, isEnglish)}: ${String(nestedValue ?? "—")}`,
      )
      .join(separator);
  }

  return String(value);
}

function AuditValuesComparison({
  oldValues,
  newValues,
  username,
  userId,
  isEnglish,
}: {
  oldValues: string | null;
  newValues: string | null;
  username?: string;
  userId?: number;
  isEnglish: boolean;
}) {
  const oldData = parseAuditValues(oldValues);
  const newData = parseAuditValues(newValues);

  const displayValue = (key: string, data: Record<string, unknown> | null) => {
    const value = data?.[key];
    if (key === "ClosedBy" && value != null && userId != null && Number(value) === userId && username) {
      return username;
    }
    return formatAuditFieldValue(key, value, isEnglish);
  };

  const keys = [
    ...new Set([...Object.keys(oldData ?? {}), ...Object.keys(newData ?? {})]),
  ].filter((key) => !hiddenAuditFields.has(key) && key !== "Value");

  if (keys.length === 0) {
    const fallback = oldData?.Value ?? newData?.Value;
    return (
      <p className="audit-empty-values">
        {fallback == null
          ? isEnglish
            ? "No additional details recorded"
            : "لا توجد تفاصيل إضافية مسجلة"
          : String(fallback)}
      </p>
    );
  }

  return (
    <div className="audit-comparison" dir={isEnglish ? "ltr" : "rtl"}>
      <div className="audit-comparison-header">
        <span>{isEnglish ? "Field" : "الحقل"}</span>
        <span>{isEnglish ? "Old Value" : "القيمة القديمة"}</span>
        <span>{isEnglish ? "New Value" : "القيمة الجديدة"}</span>
      </div>
      {keys.map((key) => (
        <div className="audit-comparison-row" key={key}>
          <strong className="audit-comparison-label">
            {getAuditFieldLabel(key, isEnglish)}
          </strong>
          <div className="audit-comparison-old">{displayValue(key, oldData)}</div>
          <div className="audit-comparison-new">{displayValue(key, newData)}</div>
        </div>
      ))}
    </div>
  );
}

export default function AuditLogsPage() {
  const [organizations, setOrganizations] = useState<AdminOrganization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const { language } = useLanguage();
  const isEnglish = language === "en";
  const dir = isEnglish ? "ltr" : "rtl";
  const locale = isEnglish ? "en-US" : "ar-EG";

  const actionLabels: Record<string, string> = {
    CREATE: isEnglish ? "Create" : "إضافة",
    UPDATE: isEnglish ? "Update" : "تعديل",
    DELETE: isEnglish ? "Delete" : "حذف",
    CLOSE: isEnglish ? "Close" : "إغلاق",
    REOPEN: isEnglish ? "Reopen" : "إعادة فتح",
    CHANGE: isEnglish ? "Change Commitment" : "تغيير الالتزام",
    UPDATE_RECEIPT_NUMBER: isEnglish ? "Update Receipt Number" : "تعديل رقم الإيصال",
  };

  const entityLabels: Record<string, string> = {
    Member: isEnglish ? "Member" : "عضو",
    Members: isEnglish ? "Members" : "الأعضاء",
    Payment: isEnglish ? "Payment" : "دفعة",
    Payments: isEnglish ? "Payments" : "المدفوعات",
    Commitment: isEnglish ? "Commitment" : "التزام",
    Commitments: isEnglish ? "Commitments" : "الالتزامات",
    User: isEnglish ? "User" : "مستخدم",
    Users: isEnglish ? "Users" : "المستخدمون",
  };

  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(emptyMeta);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [entityName, setEntityName] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<AuditLogRecord | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  useEffect(() => {
    let cancelled = false;

    const loadOrganizations = async () => {
      try {
        const result = await getOrganizations(true);

        if (!cancelled) {
          setOrganizations(result);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error
              ? error.message
              : isEnglish
                ? "Unable to load organizations"
                : "تعذر تحميل المؤسسات"
          );
        }
      }
    };

    void loadOrganizations();

    return () => {
      cancelled = true;
    };
  }, [isEnglish]);
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      const query: AuditLogQuery = {
        organizationId: organizationId
          ? Number(organizationId)
          : undefined,
        page,
        limit: 10,
        action: action || undefined,
        entityName: entityName || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      };

      try {
        const result = await getAuditLogs(query);
        if (!cancelled) {
          setLogs(result.data);
          setMeta(result.meta);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(
            error instanceof Error
              ? error.message
              : isEnglish
                ? "Unable to load audit logs"
                : "تعذر تحميل سجل العمليات",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [page, action, entityName, organizationId, dateFrom, dateTo, isEnglish]);

  const filteredLogs = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    if (!term) return logs;

    return logs.filter((log) =>
      [
        String(log.Id),
        log.User?.Username ?? "",
        log.Action,
        log.EntityName,
        String(log.EntityId),
      ].some((value) => value.toLocaleLowerCase().includes(term)),
    );
  }, [logs, search]);

  const openDetails = async (id: number) => {
    setDetailsLoading(true);
    try {
      const result = await getAuditLog(id);
      setSelectedLog(result);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : isEnglish
            ? "Unable to load operation details"
            : "تعذر تحميل تفاصيل العملية",
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setAction("");
    setEntityName("");
    setDateFrom("");
    setDateTo("");
    setPage(1);
    setOrganizationId("");
  };

  return (
    <div dir={dir} style={{ textAlign: isEnglish ? "left" : "right" }}>
      <PageTitle
        eyebrow={isEnglish ? "System Activity" : "متابعة نشاط النظام"}
        title={isEnglish ? "Audit Logs" : "سجل العمليات"}
        description={
          isEnglish
            ? "Review activities performed on members, payments, and commitments."
            : "مراجعة العمليات التي تمت على الأعضاء والمدفوعات والالتزامات."
        }
        action={
          <button className="button button-secondary" type="button" onClick={resetFilters}>
            <RefreshCw size={15} />
            {isEnglish ? "Reset Filters" : "إعادة ضبط الفلاتر"}
          </button>
        }
      />

      <div className="payment-summary-grid">
        <div className="summary-card">
          <span style={{ fontSize: 15, fontWeight: "bold" }}>
            {isEnglish ? "Total Operations" : "إجمالي العمليات"}
          </span>
          <strong>{meta.total}</strong>
          <small>{isEnglish ? "Total recorded operations" : "عدد العمليات المسجلة"}</small>
        </div>
        <div className="summary-card">
          <span style={{ fontSize: 15, fontWeight: "bold" }}>
            {isEnglish ? "Displayed Operations" : "العمليات المعروضة"}
          </span>
          <strong>{filteredLogs.length}</strong>
          <small>{isEnglish ? "On current page" : "في الصفحة الحالية"}</small>
        </div>
        <div className="summary-card">
          <span style={{ fontSize: 15, fontWeight: "bold" }}>
            {isEnglish ? "Current Page" : "الصفحة الحالية"}
          </span>
          <strong>{meta.totalPages ? `${meta.page} / ${meta.totalPages}` : "—"}</strong>
          <small>{isEnglish ? "Audit log pagination" : "ترقيم صفحات السجل"}</small>
        </div>
      </div>


      <section
        className="audit-filter-panel"
        dir={isEnglish ? "ltr" : "rtl"}
        style={{ textAlign: isEnglish ? "left" : "right" }}
        aria-label={
          isEnglish
            ? "Search and filter audit logs"
            : "البحث وتصفية سجل العمليات"
        }
      >
        <div className="audit-search-row">
          <label htmlFor="audit-search">
            {isEnglish ? "Search Audit Logs" : "البحث في سجل العمليات"}
          </label>

          <div className="audit-search-input" dir={isEnglish ? "ltr" : "rtl"}>
            <Search size={18} />

            <input
              id="audit-search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={
                isEnglish
                  ? "Search by operation ID, username, or entity ID"
                  : "ابحث برقم العملية أو اسم المستخدم أو رقم العنصر"
              }
              style={{ textAlign: isEnglish ? "left" : "right" }}
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label={isEnglish ? "Clear search" : "مسح البحث"}
              >
                <X size={16} />
              </button>
            )}
          </div>

          <p style={{ fontSize: 15 }}>
            {isEnglish
              ? "Search applies to results displayed on the current page."
              : "البحث يراجع النتائج الظاهرة في الصفحة الحالية."}
          </p>
        </div>

        <div
          className="audit-filters-heading"
          dir={isEnglish ? "ltr" : "rtl"}
        >
          <div>
            <SlidersHorizontal size={17} />
            <strong style={{ fontSize: 20 }}>{isEnglish ? "Filter Results" : "تصفية النتائج"}</strong>
          </div>

          <button style={{ fontSize: 15 }}
            type="button"
            className="audit-clear-filters-button"
            onClick={resetFilters}
          >
            {isEnglish ? "Clear All Filters" : "مسح كل الفلاتر"}
          </button>
        </div>

        <div
          className="audit-filters-grid"
          dir={isEnglish ? "ltr" : "rtl"}
          style={{
            direction: isEnglish ? "ltr" : "rtl",
            textAlign: isEnglish ? "left" : "right",
          }}
        >
          <label className="audit-filter-field">
            <span>{isEnglish ? "Action Type" : "نوع العملية"}</span>
            <select value={action} onChange={(event) => {
              setAction(event.target.value);
              setPage(1);
            }}>
              <option value="">{isEnglish ? "All Actions" : "كل العمليات"}</option>
              <option value="CREATE">{actionLabels.CREATE}</option>
              <option value="UPDATE">{actionLabels.UPDATE}</option>
              <option value="CHANGE">{actionLabels.CHANGE}</option>
              <option value="UPDATE_RECEIPT_NUMBER">{actionLabels.UPDATE_RECEIPT_NUMBER}</option>
              <option value="CLOSE">{actionLabels.CLOSE}</option>
              <option value="REOPEN">{actionLabels.REOPEN}</option>
              <option value="DELETE">{actionLabels.DELETE}</option>
            </select>
          </label>

          <label className="audit-filter-field">
            <span>{isEnglish ? "Entity Type" : "نوع العنصر"}</span>
            <select value={entityName} onChange={(event) => {
              setEntityName(event.target.value);
              setPage(1);
            }}>
              <option value="">{isEnglish ? "All Entities" : "كل العناصر"}</option>
              <option value="Member">{entityLabels.Member}</option>
              <option value="Payment">{entityLabels.Payment}</option>
              <option value="Commitment">{entityLabels.Commitment}</option>
              <option value="User">{entityLabels.User}</option>
            </select>
          </label>

          <label className="audit-filter-field">
            <span>{isEnglish ? "Organization" : "المؤسسة"}</span>

            <select
              value={organizationId}
              onChange={(event) => {
                setOrganizationId(event.target.value);
                setPage(1);
              }}
            >
              <option value="">
                {isEnglish ? "All Organizations" : "كل المؤسسات"}
              </option>

              {organizations.map((organization) => (
                <option key={organization.id} value={organization.id}>
                  {organization.name}
                </option>
              ))}
            </select>
          </label>

          <label className="audit-filter-field">
            <span>{isEnglish ? "From Date" : "من تاريخ"}</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(event) => {
                setDateFrom(event.target.value);
                setPage(1);
              }}
            />
          </label>

          <label className="audit-filter-field">
            <span>{isEnglish ? "To Date" : "إلى تاريخ"}</span>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(event) => {
                setDateTo(event.target.value);
                setPage(1);
              }}
            />
          </label>
        </div>
      </section>

      <section className="members-section">
        <div className="list-heading">
          <div>
            <h2>{isEnglish ? "System Activity Log" : "سجل نشاط النظام"}</h2>
            <p style={{ fontSize: 15 }}>
              {isEnglish
                ? "Each recorded action with its user, timestamp, and affected entity"
                : "كل عملية مسجلة مع المستخدم والتوقيت والعنصر المتأثر"}
            </p>
          </div>
        </div>


        <div className="panel members-table-panel audit-table-panel">
          <div className="table-scroll">
            <table className="audit-logs-table" dir={dir}>
              <colgroup>
                <col style={{ width: "10%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "16%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "12%" }} />
                <col style={{ width: "20%" }} />
                <col style={{ width: "12%" }} />
              </colgroup>

              <thead>
                <tr>
                  <th>{isEnglish ? "Operation ID" : "رقم العملية"}</th>
                  <th>{isEnglish ? "User" : "المستخدم"}</th>
                  <th>{isEnglish ? "Action" : "العملية"}</th>
                  <th>{isEnglish ? "Entity" : "العنصر"}</th>
                  <th>{isEnglish ? "Entity ID" : "رقم العنصر"}</th>
                  <th>{isEnglish ? "Date & Time" : "التاريخ والوقت"}</th>
                  <th>{isEnglish ? "Details" : "التفاصيل"}</th>
                </tr>
              </thead>

              <tbody>
                {loading && logs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center">
                      {isEnglish
                        ? "Loading audit logs..."
                        : "جارٍ تحميل سجل العمليات..."}
                    </td>
                  </tr>
                ) : filteredLogs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center">
                      {isEnglish
                        ? "No operations match the selected filters"
                        : "لا توجد عمليات مطابقة للفلاتر"}
                    </td>
                  </tr>
                ) : (
                  filteredLogs.map((log) => (
                    <tr key={log.Id}>
                      <td className="id-cell">#{log.Id}</td>

                      <td>
                        <strong className="audit-table-username">
                          {log.User?.Username ??
                            `${isEnglish ? "User" : "مستخدم"} #${log.UserId}`}
                        </strong>
                      </td>

                      <td>
                        <span className="filter-chip selected audit-action-chip">
                          {actionLabels[log.Action] ?? log.Action}
                        </span>
                      </td>

                      <td>
                        {entityLabels[log.EntityName] ?? log.EntityName}
                      </td>

                      <td>{log.EntityId ?? "—"}</td>

                      <td className="audit-date-cell">
                        {formatDate(log.CreatedAt, locale)}
                      </td>

                      <td>
                        <div className="audit-details-cell">
                          <button
                            type="button"
                            className="row-action"
                            title={isEnglish ? "View details" : "عرض التفاصيل"}
                            aria-label={isEnglish ? "View details" : "عرض التفاصيل"}
                            onClick={() => void openDetails(log.Id)}
                            disabled={detailsLoading}
                          >
                            <Eye size={19} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="pagination-controls" dir={dir}>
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
                ? `Page ${meta.page} of ${meta.totalPages || 1}`
                : `صفحة ${meta.page} من ${meta.totalPages || 1}`}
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

      {selectedLog && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedLog(null);
          }}
        >
          <section
            className="payment-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="audit-details-title"
            dir={dir}
            style={{ textAlign: isEnglish ? "left" : "right" }}
          >
            <header className="modal-header">
              <div>
                <div className="eyebrow">
                  {isEnglish ? "Audit Log Details" : "تفاصيل سجل العمليات"}
                </div>
                <h2 id="audit-details-title">
                  {isEnglish ? "Operation" : "العملية رقم"} #{selectedLog.Id}
                </h2>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={() => setSelectedLog(null)}
                aria-label={isEnglish ? "Close" : "إغلاق"}
              >
                <X size={19} />
              </button>
            </header>

            <div className="modal-body">
              <div className="allocation-box">
                <div style={{ fontSize: 15, fontWeight: "bold" }} className="allocation-row">
                  <span>{isEnglish ? "User" : "المستخدم"}</span>
                  <b>
                    {selectedLog.User?.Username ?? `${isEnglish ? "User" : "مستخدم"} #${selectedLog.UserId}`}
                  </b>
                </div>
                <div style={{ fontSize: 15, fontWeight: "bold" }} className="allocation-row">
                  <span>{isEnglish ? "Action Type" : "نوع العملية"}</span>
                  <b>{actionLabels[selectedLog.Action] ?? selectedLog.Action}</b>
                </div>
                <div style={{ fontSize: 15, fontWeight: "bold" }} className="allocation-row">
                  <span>{isEnglish ? "Entity" : "العنصر"}</span>
                  <b>
                    {entityLabels[selectedLog.EntityName] ?? selectedLog.EntityName} #{selectedLog.EntityId}
                  </b>
                </div>
                <div style={{ fontSize: 15, fontWeight: "bold" }} className="allocation-row">
                  <span>{isEnglish ? "Date & Time" : "التاريخ والوقت"}</span>
                  <b>{formatDate(selectedLog.CreatedAt, locale)}</b>
                </div>
                <div style={{ fontSize: 15, fontWeight: "bold" }} className="section-label">
                  {isEnglish ? "Changes Comparison" : "مقارنة التغييرات"}
                </div>
                <AuditValuesComparison
                  oldValues={selectedLog.OldValues}
                  newValues={selectedLog.NewValues}
                  username={selectedLog.User?.Username}
                  userId={selectedLog.User?.Id}
                  isEnglish={isEnglish}
                />
              </div>
            </div>

            <footer className="modal-footer">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setSelectedLog(null)}
              >
                {isEnglish ? "Close" : "إغلاق"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}
