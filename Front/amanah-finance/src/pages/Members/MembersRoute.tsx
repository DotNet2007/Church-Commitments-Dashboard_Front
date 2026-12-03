import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useLocation, useOutletContext } from "react-router-dom";
import { toast } from "sonner";
import MembersPage from "./MembersPage";
import MemberFormModal, { type MemberFormValues } from "./MemberFormModal";
import {
  createMember,
  getMembers,
  updateMember,
  closeMember,
  reopenMember,
  type MemberRecord,
  type MembersSort,
} from "../../services/api/membersApi";
import { useLanguage } from "../../context/LanguageContext";
type DashboardContext = {
  openPayment: () => void;
};
// const CLOSED_MEMBERS_KEY = "amanah_closed_members";

// const getStoredClosedMembers = (): MemberRecord[] => {
//   try {
//     const stored = localStorage.getItem(CLOSED_MEMBERS_KEY);
//     const parsed = stored ? JSON.parse(stored) : [];

//     return Array.isArray(parsed)
//       ? parsed.filter(
//           (member): member is MemberRecord =>
//             typeof member?.Id === "number" && member.IsClosed === true,
//         )
//       : [];
//   } catch {
//     return [];
//   }
// };

// const saveStoredClosedMembers = (members: MemberRecord[]) => {
//   localStorage.setItem(CLOSED_MEMBERS_KEY, JSON.stringify(members));
// };
export default function MembersRoute() {
  const navigate = useNavigate();
  const location = useLocation();

const { openPayment } =
  useOutletContext<DashboardContext>();

const { t, language } = useLanguage();
const isEnglish = language === "en";

  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [search, setSearch] = useState("");
 const [filter, setFilter] = useState("نشط");
  const [sort, setSort] = useState<MembersSort | "newest">("newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] =
    useState<MemberRecord | null>(null);
  const [saving, setSaving] = useState(false);

//   const loadMembers = useCallback(async (showLoader = true) => {
//   if (showLoader) setLoading(true);
//   setError(null);

//   try {
//     const result = await getMembers(sort === "newest" ? undefined : sort);
//     const storedClosedMembers = getStoredClosedMembers();

//     const combinedMembers = [
//       ...result,
//       ...storedClosedMembers.filter(
//         (closedMember) =>
//           !result.some((member) => member.Id === closedMember.Id),
//       ),
//     ];

//     setMembers(combinedMembers);
//   } catch (err: unknown) {
//     const message =
//       err instanceof Error ? err.message : "تعذر تحميل الأعضاء";

//     setError(message);
//     toast.error(t(message));
//   } finally {
//     setLoading(false);
//   }
// }, [t]);


const loadMembers = useCallback(async (showLoader = true) => {
  if (showLoader) setLoading(true);
  setError(null);

  try {
    const result = await getMembers(sort === "newest" ? undefined : sort);

    // اعرض فقط الأعضاء الراجعين من الـ API
    setMembers(result);
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "تعذر تحميل الأعضاء";

    setError(message);
    toast.error(t(message));
  } finally {
    setLoading(false);
  }
}, [t, sort]);
  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return members.filter((member) => {
      const matchesSearch =
        !query ||
        [member.FullName, member.Phone ?? "", String(member.Id)].some((value) =>
          value.toLocaleLowerCase().includes(query),
        );
      const matchesStatus =
        filter === "الكل" ||
        (filter === "نشط" && !member.IsClosed) ||
        (filter === "مغلق" && member.IsClosed);
      return matchesSearch && matchesStatus;
    });
  }, [members, search, filter]);

  const openAdd = () => {
    setEditingMember(null);
    setFormOpen(true);
  };
  useEffect(() => {
    if (location.state?.openAddMember) {
      openAdd();

      navigate(location.pathname, {
        replace: true,
        state: null,
      });
    }
  }, [location.state, location.pathname, navigate]);
  const openEdit = (member: MemberRecord) => {
    setEditingMember(member);
    setFormOpen(true);
  };
  const saveMember = async (values: MemberFormValues) => {
    setSaving(true);

    try {
      if (editingMember) {
        const payload = {
          FullName: values.FullName.trim(),
          Phone: values.Phone.trim() || null,
          JoiningDate: values.JoiningDate,
          Notes: values.Notes.trim() || null,
        };

        const updatedMember = await updateMember(editingMember.Id, payload);

        // تحديث العضو مباشرة داخل الـ State
        setMembers((current) =>
          current.map((member) =>
            member.Id === updatedMember.Id
              ? {
                  ...member,
                  ...updatedMember,
                  Commitments: member.Commitments,
                }
              : member,
          ),
        );

       toast.success(t("تم تحديث بيانات العضو بنجاح"));
      } else {
        await createMember({
          FullName: values.FullName.trim(),
          Phone: values.Phone.trim() || undefined,
          JoiningDate: values.JoiningDate,
          Notes: values.Notes.trim() || undefined,
          AmountPerPeriod: Number(values.AmountPerPeriod),
          Frequency: values.Frequency,
          EffectiveFrom: values.EffectiveFrom,
        });

       toast.success(t("تم إضافة العضو والالتزام الأول بنجاح"));

        await loadMembers(false);
      }

      setFormOpen(false);
      setEditingMember(null);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "تعذر حفظ بيانات العضو";
toast.error(
  t(err instanceof Error ? err.message : "تعذر حفظ بيانات العضو")
);
    } finally {
      setSaving(false);
    }
  };
//   const toggleMemberStatus = async (member: MemberRecord) => {
//     const isClosing = !member.IsClosed;

// const confirmed = window.confirm(
//   isEnglish
//     ? isClosing
//       ? `Are you sure you want to close member "${member.FullName}"?`
//       : `Are you sure you want to reactivate member "${member.FullName}"?`
//     : isClosing
//       ? `هل أنت متأكد من إغلاق العضو "${member.FullName}"؟`
//       : `هل أنت متأكد من إعادة تفعيل العضو "${member.FullName}"؟`
// );

//     if (!confirmed) return;

//     try {
//       if (isClosing) {
//         await closeMember(member.Id);

//         const closedMember = {
//           ...member,
//           IsClosed: true,
//         };

//         const storedClosedMembers = getStoredClosedMembers();

//         saveStoredClosedMembers([
//           ...storedClosedMembers.filter((item) => item.Id !== member.Id),
//           closedMember,
//         ]);

//         setMembers((current) =>
//           current.map((item) => (item.Id === member.Id ? closedMember : item)),
//         );

//         toast.success(t("تم إغلاق العضو بنجاح"));
//       } else {
//         await reopenMember(member.Id);

//         const storedClosedMembers = getStoredClosedMembers();

//         saveStoredClosedMembers(
//           storedClosedMembers.filter((item) => item.Id !== member.Id),
//         );

//         await loadMembers(false);

//         toast.success(t("تم إعادة تفعيل العضو بنجاح"));
//       }
//     } catch (err: unknown) {
//       const message =
//         err instanceof Error ? err.message : "تعذر تحديث حالة العضو";

//      toast.error(
//   t(err instanceof Error ? err.message : "تعذر تحديث حالة العضو")
// );
//     }
//   };
 

const [statusConfirmation, setStatusConfirmation] = useState<{
  member: MemberRecord;
  isClosing: boolean;
} | null>(null);
const toggleMemberStatus = (member: MemberRecord) => {
  setStatusConfirmation({
    member,
    isClosing: !member.IsClosed,
  });
};

const confirmMemberStatusChange = async () => {
  if (!statusConfirmation) return;

  const { member, isClosing } = statusConfirmation;

  try {
    if (isClosing) {
      await closeMember(member.Id);

      setMembers(current =>
        current.map(item =>
          item.Id === member.Id
            ? { ...item, IsClosed: true }
            : item
        )
      );

      toast.success(t("تم إغلاق العضو بنجاح"));
    } else {
      await reopenMember(member.Id);

      setMembers(current =>
        current.map(item =>
          item.Id === member.Id
            ? { ...item, IsClosed: false }
            : item
        )
      );

      toast.success(t("تم إعادة تفعيل العضو بنجاح"));
    }

    setStatusConfirmation(null);
  } catch (err: unknown) {
    toast.error(
      t(
        err instanceof Error
          ? err.message
          : "تعذر تحديث حالة العضو"
      )
    );
  }
};


return (
    <>
      <MembersPage
        members={filteredMembers}
        search={search}
        setSearch={setSearch}
        filter={filter}
        setFilter={setFilter}
        sort={sort}
        setSort={setSort}
        loading={loading}
        error={error}
        onAddPayment={openPayment}
        onEdit={openEdit}
        onView={(member) => navigate(`/members/${member.Id}`)}
        onToggleStatus={toggleMemberStatus}
      />
      {statusConfirmation && (
  <div
    className="modal-backdrop"
    onMouseDown={(e) => {
      if (e.target === e.currentTarget) {
        setStatusConfirmation(null);
      }
    }}
  >
    <section
      className="payment-modal member-form-modal"
      role="dialog"
      aria-modal="true"
      dir={isEnglish ? "ltr" : "rtl"}
      style={{
        maxWidth: "440px",
        width: "calc(100% - 32px)",
        textAlign: isEnglish ? "left" : "right",
      }}
    >
      <header className="modal-header">
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>
          {isEnglish ? "Confirm Action" : "تأكيد العملية"}
        </h2>

        {/* <button
          type="button"
          className="icon-button"
          onClick={() => setStatusConfirmation(null)}
          aria-label={isEnglish ? "Close" : "إغلاق"}
        >
          ×
        </button> */}
      </header>

      <div className="modal-body member-form-body">
        <p style={{ fontSize: 15, lineHeight: 1.9 }}>
          {isEnglish
            ? `Are you sure you want to ${
                statusConfirmation.isClosing
                  ? "close"
                  : "reactivate"
              } the member "${statusConfirmation.member.FullName}"?`
            : `هل أنت متأكد من ${
                statusConfirmation.isClosing
                  ? "إغلاق"
                  : "إعادة تفعيل"
              } العضو "${statusConfirmation.member.FullName}"؟`}
        </p>
      </div>

      <footer className="modal-footer">
        <button
          type="button"
          className="button button-primary"
          onClick={confirmMemberStatusChange}
        >
          {isEnglish ? "OK" : "موافق"}
        </button>

        <button
          type="button"
          className="button button-secondary"
          onClick={() => setStatusConfirmation(null)}
        >
          {isEnglish ? "Cancel" : "إلغاء"}
        </button>
      </footer>
    </section>
  </div>
)}
      {formOpen && (
      <MemberFormModal
  member={editingMember}
  saving={saving}
  onClose={() => {
    if (!saving) {
      setFormOpen(false);
      setEditingMember(null);
    }
  }}
  onSubmit={saveMember}
/>
      )}
    </>
  );
}
