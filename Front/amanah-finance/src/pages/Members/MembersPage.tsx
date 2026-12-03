import {
  Download,
  Plus,
  Search,
  Pencil,
  Power,
  RotateCcw,
  ArrowUpDown,
  ArrowUpAZ,
  ArrowDownAZ,
} from "lucide-react";
import PageTitle from "../../components/common/PageTitle";
import type { MemberRecord, MembersSort } from "../../services/api/membersApi";
import { useState } from "react";
import { useLanguage } from "../../context/LanguageContext";
const money = (value: string | number, currencyLabel: string) =>
  `${Number(value).toLocaleString("en-US", { maximumFractionDigits: 2 })} ${currencyLabel}`;

const date = (value: string, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));

export default function MembersPage({
  members,
  search,
  setSearch,
  filter,
  setFilter,
  sort,
  setSort,
  loading,
  error,
  onAddPayment,
  onEdit,
  onView,
  onToggleStatus,
}: {
  members: MemberRecord[];
  search: string;
  setSearch: (s: string) => void;
  filter: string;
  setFilter: (s: string) => void;
  sort: MembersSort | "newest";
  setSort: (s: MembersSort | "newest") => void;
  loading: boolean;
  error: string | null;
  onAddPayment: () => void;
  onEdit: (member: MemberRecord) => void;
  onView: (member: MemberRecord) => void;
  onToggleStatus: (member: MemberRecord) => void;
}) {
  const [isAlphabetical, setIsAlphabetical] = useState(false);
  const { language, t } = useLanguage();
  const dateLocale = language === "ar" ? "ar-EG" : "en-US";
  const currencyLabel = t("ج.م");
  const displayedMembers = isAlphabetical
  ? [...members].sort((a, b) =>
      a.FullName.localeCompare(
        b.FullName,
        language === "ar" ? "ar" : "en",
        { sensitivity: "base" }
      )
    )
  : members;
  return (
    <>
      <PageTitle
        eyebrow="دليل الأعضاء"
        title="إدارة الأعضاء"
        description="تابع بيانات الأعضاء والتزاماتهم الشهرية من مكان واحد."
        action={
          <button className="button button-primary" onClick={onAddPayment}>
            <Plus size={17} />
            تسجيل دفعة جديدة
          </button>
        }
      />
      <section className="filter-panel members-filter-panel">
        <div className="search-field">
          <Search size={15} />
          <input
            placeholder="ابحث بالاسم أو المعرف أو رقم الهاتف"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filter-row">
          {/* <SlidersHorizontal size={14} /> */}
          {/* <select
            aria-label={t("ترتيب الأعضاء")}
            value={sort}
          onChange={(event) => {
  setIsAlphabetical(false);
  setSort(event.target.value as MembersSort | "newest");
}}
            className="filter-chip"
          >
           <option value="newest">{t("الأحدث أولاً")}</option>
<option value="asc">{t("الاسم: أ - ي")}</option>
<option value="desc">{t("الاسم: ي - أ")}</option>
          </select> */}

          {[ "نشط","الكل", "مغلق"].map((item) => (
            <button
              key={item}
              className={`filter-chip ${filter === item ? "selected" : ""}`}
              onClick={() => setFilter(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </section>
      <section className="members-section">
        <div className="list-heading">
          <div>
            <h2>قائمة الأعضاء</h2>
            <p style={{ fontSize: 15 }}>{members.length} أعضاء</p>
          </div>
          <button className="text-link" onClick={() => window.print()}>
            <Download size={13} /> طباعة القائمة
          </button>
        </div>
        <div className="panel members-table-panel">
          <div className="table-scroll">
            <table
              className="members-table"
              style={{ width: "100%", tableLayout: "fixed" }}
            >
              <colgroup>
                <col style={{ width: "18%" }} />
                <col style={{ width: "13%" }} />
                <col style={{ width: "15%" }} />
                <col style={{ width: "17%" }} />
                <col style={{ width: "11%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "12%" }} />
              </colgroup>
              <thead>
                <tr>
                  {/* <th>المعرف</th> */}
 <th>
  <button
    type="button"
    onClick={() => {
      setSort(
        sort === "newest"
          ? "asc"
          : sort === "asc"
            ? "desc"
            : "newest"
      );
    }}
    className="flex items-center gap-2"
    title={
      sort === "newest"
        ? "الأحدث أولاً"
        : sort === "asc"
          ? "ترتيب تنازلي"
          : "ترتيب الأحدث أولاً"
    }
  >
    {t("اسم العضو")}

    {sort === "newest" && <ArrowUpDown size={20} />}
    {sort === "asc" && <ArrowUpAZ size={20} />}
    {sort === "desc" && <ArrowDownAZ size={20} />}
  </button>
</th>
                  <th className="members-centered-cell">رقم الهاتف</th>
                  <th className="members-centered-cell">تاريخ بداية الالتزام</th>
                  <th className="members-centered-cell">قيمة الالتزام لكل فترة</th>
                  <th className="members-centered-cell">الحالة</th>
                  <th className="members-centered-cell">ملاحظات</th>
                  <th className="actions-column members-centered-cell">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
               {displayedMembers.map((member) => {
                  const commitments = member.Commitments ?? [];
                  const today = new Date();

                  const todayKey = [
                    today.getFullYear(),
                    String(today.getMonth() + 1).padStart(2, "0"),
                    String(today.getDate()).padStart(2, "0"),
                  ].join("-");

                  // const current = commitments
                  //   .filter((item) => {
                  //     const start = item.EffectiveFrom.slice(0, 10);
                  //     const end = item.EffectiveTo?.slice(0, 10);

                  //     return start <= todayKey && (!end || end >= todayKey);
                  //   })
                  //   .sort((a, b) =>
                  //     b.EffectiveFrom.localeCompare(a.EffectiveFrom),
                  //   )[0];
const sorted = [...commitments].sort((a, b) =>
  b.EffectiveFrom.localeCompare(a.EffectiveFrom),
);

const activeNow = sorted.find((item) => {
  const start = item.EffectiveFrom.slice(0, 10);
  const end = item.EffectiveTo?.slice(0, 10);
  return start <= todayKey && (!end || end >= todayKey);
});

// أقرب التزام مستقبلي (أصغر تاريخ بداية أكبر من النهارده)
const upcoming = [...sorted]
  .reverse()
  .find((item) => item.EffectiveFrom.slice(0, 10) > todayKey);

const current = activeNow ?? upcoming ?? sorted[0];
const isUpcoming = !activeNow && !!upcoming && current === upcoming;
                  return (
                    <tr
                      key={member.Id}
                      className="member-clickable-row"
                      onClick={() => onView(member)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onView(member);
                        }
                      }}
                      tabIndex={0}
                      role="button"
                      aria-label={`عرض تفاصيل العضو ${member.FullName}`}
                    >
                      {/* <td className="id-cell">{member.Id}</td> */}
                      <td>
                        <button
                          type="button"
                          className="member-name-link"
                          onClick={(e) => {
                            e.stopPropagation();
                            onView(member);
                          }}
                        >
                          <strong>{member.FullName}</strong>
                        </button>
                      </td>
                      <td className="members-centered-cell">{member.Phone || "—"}</td>
                      <td className="members-centered-cell">{current?.EffectiveFrom ? date(current.EffectiveFrom, dateLocale) : "—"}</td>
                      {/* <td className="amount-cell members-centered-cell">
                        {current ? (
                          <>
                            <strong>{money(current.AmountPerPeriod, currencyLabel)}</strong>
                            <div className="text-muted">
                              {current.Frequency === "MONTHLY" && "شهري"}
                              {current.Frequency === "QUARTERLY" && "ربع سنوي"}
                              {current.Frequency === "HALF_YEARLY" &&
                                "نصف سنوي"}
                              {current.Frequency === "YEARLY" && "سنوي"}
                            </div>
                          </>
                        ) : (
                          "—"
                        )}
                      </td> */}
                      <td className="amount-cell">
  {current ? (
    <>
      <strong>{money(current.AmountPerPeriod, currencyLabel)}</strong>
      <div className="text-muted">
        {current.Frequency === "MONTHLY" && "شهري"}
        {current.Frequency === "QUARTERLY" && "ربع سنوي"}
        {current.Frequency === "HALF_YEARLY" && "نصف سنوي"}
        {current.Frequency === "YEARLY" && "سنوي"}
        {/* {isUpcoming && ` • يبدأ ${date(current.EffectiveFrom, dateLocale)}`} */}
      </div>
    </>
  ) : (
    "—"
  )}
</td>
                      <td className="members-centered-cell">
                        <span
                          className={`status ${member.IsClosed ? "status-late" : "status-paid"}`}
                        >
                          <i />
                          {member.IsClosed ? "مغلق" : "نشط"}
                        </span>
                      </td>
                      <td className="members-centered-cell">
  <span
    dir={language === "en" ? "ltr" : "rtl"}
    title={
      member.Notes === "Fictional demo record. Safe to edit or delete."
        ? language === "ar"
          ? "سجل تجريبي افتراضي. يمكن تعديله أو حذفه بأمان."
          : "Fictional demo record. Safe to edit or delete."
        : member.Notes || "—"
    }
    style={{
      display: "block",
      maxWidth: "100%",
      overflow: "hidden",
      textOverflow: "ellipsis",
      whiteSpace: "nowrap",
      paddingInline: "6px",
    }}
  >
    {member.Notes === "Fictional demo record. Safe to edit or delete."
      ? language === "ar"
        ? "سجل تجريبي افتراضي. يمكن تعديله أو حذفه بأمان."
        : "Fictional demo record. Safe to edit or delete."
      : member.Notes || "—"}
  </span>
</td>
                      <td className="actions-column members-centered-cell">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            className="icon-button member-edit-button"
                            title="تعديل العضو"
                            aria-label="تعديل العضو"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEdit(member);
                            }}
                          >
                            <Pencil size={14} />
                          </button>

                          <button
                            type="button"
                            className="icon-button"
                            title={
                              member.IsClosed
                                ? "إعادة تفعيل العضو"
                                : "إغلاق العضو"
                            }
                            aria-label={
                              member.IsClosed
                                ? "إعادة تفعيل العضو"
                                : "إغلاق العضو"
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleStatus(member);
                            }}
                          >
                            {member.IsClosed ? (
                              <RotateCcw size={14} />
                            ) : (
                              <Power size={14} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {loading && (
              <div className="empty-state">جاري تحميل بيانات الأعضاء...</div>
            )}
            {!loading && error && (
              <div className="empty-state">
                تعذر تحميل البيانات. راجع الاتصال بالـ API وحاول مرة أخرى.
              </div>
            )}
           {!loading && !error && members.length === 0 && (
  <div className="empty-state">
    {language === "en"
      ? "No matching search results."
      : "لا توجد نتائج مطابقة للبحث."}
  </div>
)}
          </div>
        </div>
      </section>
    </>
  );
}