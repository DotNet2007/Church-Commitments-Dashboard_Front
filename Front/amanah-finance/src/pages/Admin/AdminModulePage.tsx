import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowRight,
  Bold,
  Building2,
  Check,
  CircleAlert,
  Eye,
  KeyRound,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { ApiError } from "../../services/api/api";
import {
  createOrganization,
  createOrganizationUser,
  getAdminUser,
  getOrganization,
  getOrganizationUsers,
  getOrganizations,
  resetAdminUserPassword,
  updateAdminUser,
  updateAdminUserStatus,
  updateOrganization,
  updateOrganizationStatus,
  type AdminOrganization,
  type AdminUser,
  type CreateOrganizationRequest,
} from "../../services/api/adminApi";
import PageTitle from "../../components/common/PageTitle";

const dateText = (value?: string | null) =>
  value
    ? new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" }).format(
        new Date(value),
      )
    : "—";

function errorText(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 403)
      return "ليس لديك صلاحية الوصول إلى إدارة المؤسسات والمستخدمين.";
    if (error.status === 404)
      return "السجل المطلوب غير موجود. حدّث البيانات وحاول مرة أخرى.";
    if (error.status === 409)
      return (
        error.message || "يوجد تعارض في البيانات أو لا يمكن تنفيذ تغيير الحالة."
      );
    if (error.status === 400) return error.message || "راجع البيانات المدخلة.";
  }
  return error instanceof Error ? error.message : "حدث خطأ غير متوقع.";
}

function Modal({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className="admin-modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className={`admin-modal${wide ? " admin-modal-wide" : ""}`} role="dialog" aria-modal="true">
        <header className="admin-modal-head">
          <div>
            <span className="eyebrow">إدارة المنصة</span>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required = false,
  maxLength,
  minLength,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  required?: boolean;
  maxLength?: number;
  minLength?: number;
  hint?: string;
}) {
  return (
    <label className="admin-field">
      <span>
        {label}
        {required && <b> *</b>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        maxLength={maxLength}
        minLength={minLength}
        autoComplete={type === "password" ? "new-password" : "off"}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}

function OrganizationForm({
  organization,
  onClose,
  onSaved,
  onForbidden,
}: {
  organization?: AdminOrganization | null;
  onClose: () => void;
  onSaved: () => void;
  onForbidden?: () => void;
}) {
  const creating = !organization;
  const [code, setCode] = useState(organization?.code ?? "");
  const [name, setName] = useState(organization?.name ?? "");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (creating) {
        const body: CreateOrganizationRequest = {
          code: code.trim(),
          name: name.trim(),
          adminUser: { username: username.trim().toLowerCase(), password },
        };
        await createOrganization(body);
        toast.success("تم إنشاء المؤسسة والحساب الأول بنجاح.");
      } else {
        await updateOrganization(organization.id, {
          code: code.trim(),
          name: name.trim(),
        });
        toast.success("تم تحديث بيانات المؤسسة.");
      }
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) onForbidden?.();
      toast.error(errorText(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      title={creating ? "إنشاء مؤسسة جديدة" : "تعديل المؤسسة"}
      subtitle={
        creating
          ? "أدخل بيانات المؤسسة وأنشئ أول حساب مستخدم لها."
          : "يمكن تعديل كود المؤسسة واسمها فقط."
      }
      onClose={onClose}
    >
      <form className="admin-form" onSubmit={submit}>
        <div className="admin-form-section">
          <h3>
            <Building2 size={16} /> بيانات المؤسسة
          </h3>
          <Field
            label="كود المؤسسة"
            value={code}
            onChange={setCode}
            required
            maxLength={20}
            hint="من 1 إلى 20 حرفاً."
          />
          <Field
            label="اسم المؤسسة"
            value={name}
            onChange={setName}
            required
            maxLength={150}
          />
        </div>
        {creating && (
          <div className="admin-form-section">
            <h3>
              <UserRound size={16} /> الحساب الأول
            </h3>
            <Field
              label="اسم المستخدم"
              value={username}
              onChange={setUsername}
              required
              maxLength={50}
              hint="سيتم تحويل اسم المستخدم إلى أحرف صغيرة."
            />
            <Field
              label="كلمة المرور"
              value={password}
              onChange={setPassword}
              type="password"
              required
              minLength={8}
              maxLength={128}
              hint="من 8 إلى 128 حرفاً."
            />
          </div>
        )}
        <div className="admin-modal-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={onClose}
            disabled={saving}
          >
            إلغاء
          </button>
          <button
            type="submit"
            className="button button-primary"
            disabled={saving}
          >
            {saving
              ? "جارٍ الحفظ..."
              : creating
                ? "إنشاء المؤسسة"
                : "حفظ التعديلات"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function UserForm({
  organizationId,
  onClose,
  onSaved,
  onForbidden,
}: {
  organizationId: number;
  onClose: () => void;
  onSaved: () => void;
  onForbidden?: () => void;
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createOrganizationUser(organizationId, {
        username: username.trim().toLowerCase(),
        password,
      });
      toast.success("تمت إضافة المستخدم.");
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) onForbidden?.();
      toast.error(errorText(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      title="إضافة مستخدم"
      subtitle="سيتم إنشاء المستخدم داخل المؤسسة المحددة."
      onClose={onClose}
    >
      <form className="admin-form" onSubmit={submit}>
        <Field
          label="اسم المستخدم"
          value={username}
          onChange={setUsername}
          required
          maxLength={50}
        />
        <Field
          label="كلمة المرور"
          value={password}
          onChange={setPassword}
          type="password"
          required
          minLength={8}
          maxLength={128}
        />
        <div className="admin-modal-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={onClose}
            disabled={saving}
          >
            إلغاء
          </button>
          <button className="button button-primary" disabled={saving}>
            {saving ? "جارٍ الإضافة..." : "إضافة المستخدم"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function UserEditModal({
  user,
  mode,
  onClose,
  onSaved,
  onForbidden,
}: {
  user: AdminUser;
  mode: "edit" | "password";
  onClose: () => void;
  onSaved: () => void;
  onForbidden?: () => void;
}) {
  const [username, setUsername] = useState(user.username);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === "password" && password !== confirm) {
      toast.error("كلمتا المرور غير متطابقتين.");
      return;
    }
    setSaving(true);
    try {
      if (mode === "edit")
        await updateAdminUser(user.id, {
          username: username.trim().toLowerCase(),
        });
      else await resetAdminUserPassword(user.id, password);
      toast.success(
        mode === "edit"
          ? "تم تحديث اسم المستخدم."
          : "تم تغيير كلمة المرور وإبطال الجلسات الحالية.",
      );
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) onForbidden?.();
      toast.error(errorText(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      title={mode === "edit" ? "تعديل اسم المستخدم" : "إعادة تعيين كلمة المرور"}
      subtitle={
        mode === "password"
          ? "سيتم تسجيل خروج المستخدم من الجلسات الحالية."
          : "اسم المستخدم يجب أن يكون من 1 إلى 50 حرفاً."
      }
      onClose={onClose}
    >
      <form className="admin-form" onSubmit={submit}>
        {mode === "edit" ? (
          <Field
            label="اسم المستخدم"
            value={username}
            onChange={setUsername}
            required
            maxLength={50}
          />
        ) : (
          <>
            <Field
              label="كلمة المرور الجديدة"
              value={password}
              onChange={setPassword}
              type="password"
              required
              minLength={8}
              maxLength={128}
            />
            <Field
              label="تأكيد كلمة المرور"
              value={confirm}
              onChange={setConfirm}
              type="password"
              required
              minLength={8}
              maxLength={128}
            />
          </>
        )}
        <div className="admin-modal-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={onClose}
            disabled={saving}
          >
            إلغاء
          </button>
          <button className="button button-primary" disabled={saving}>
            {saving ? "جارٍ التنفيذ..." : "تأكيد"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function StatusPill({ active }: { active: boolean }) {
  return (
    <span className={`admin-status ${active ? "is-active" : "is-inactive"}`}>
      <i />
      {active ? "نشط" : "غير نشط"}
    </span>
  );
}

export default function AdminModulePage({
  view,
}: {
  view: "organizations" | "organization" | "user";
}) {
  const { organizationId, userId } = useParams();
  const navigate = useNavigate();
  const [organizations, setOrganizations] = useState<AdminOrganization[]>([]);
  const [organization, setOrganization] = useState<AdminOrganization | null>(
    null,
  );
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [selectedUser, setSelectedUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [accessDenied, setAccessDenied] = useState(false);
  const [includeInactive, setIncludeInactive] = useState(false);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<
    "create" | "edit" | "addUser" | "viewUser" | "editUser" | "password" | null
  >(null);

  const loadOrganizations = useCallback(async () => {
    setLoading(true);
    setAccessDenied(false);
    try {
      setOrganizations(await getOrganizations(true));
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) setAccessDenied(true);
      toast.error(errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadOrganization = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    setAccessDenied(false);
    try {
      const id = Number(organizationId);
      const [org, list] = await Promise.all([
        getOrganization(id),
        getOrganizationUsers(id, true),
      ]);
      setOrganization(org);
      setUsers(list);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) setAccessDenied(true);
      toast.error(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  const loadUser = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setAccessDenied(false);
    try {
      setSelectedUser(await getAdminUser(Number(userId)));
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) setAccessDenied(true);
      toast.error(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (view === "organizations") void loadOrganizations();
    else if (view === "organization") void loadOrganization();
    else void loadUser();
  }, [view, loadOrganizations, loadOrganization, loadUser]);

  const visibleOrganizations = useMemo(
    () =>
      organizations.filter(
        (o) =>
          (includeInactive || o.isActive) &&
          [o.name, o.code, String(o.id)].some((v) =>
            v.toLowerCase().includes(search.trim().toLowerCase()),
          ),
      ),
    [organizations, includeInactive, search],
  );
  const visibleUsers = useMemo(
    () =>
      users.filter(
        (u) =>
          (includeInactive || u.isActive) &&
          [u.username, String(u.id)].some((v) =>
            v.toLowerCase().includes(search.trim().toLowerCase()),
          ),
      ),
    [users, includeInactive, search],
  );

  const toggleOrganization = async (org: AdminOrganization) => {
    const next = !org.isActive;
    if (
      !window.confirm(
        next
          ? `هل تريد إعادة تفعيل مؤسسة "${org.name}"؟`
          : `تعطيل مؤسسة "${org.name}"؟ لن يتمكن مستخدموها من استخدام المؤسسة.`,
      )
    )
      return;
    try {
      await updateOrganizationStatus(org.id, next);
      toast.success(next ? "تم تفعيل المؤسسة." : "تم تعطيل المؤسسة.");
      if (view === "organizations") await loadOrganizations();
      else await loadOrganization();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) setAccessDenied(true);
      toast.error(errorText(err));
    }
  };
  const toggleUser = async (u: AdminUser) => {
    const next = !u.isActive;
    if (
      !window.confirm(
        next
          ? `إعادة تفعيل المستخدم "${u.username}"؟`
          : `تعطيل المستخدم "${u.username}"؟ سيتم إبطال جلساته الحالية.`,
      )
    )
      return;
    try {
      await updateAdminUserStatus(u.id, next);
      toast.success(next ? "تم تفعيل المستخدم." : "تم تعطيل المستخدم.");
      await loadOrganization();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) setAccessDenied(true);
      toast.error(errorText(err));
    }
  };

  if (accessDenied)
    return (
      <section className="admin-empty-error">
        <ShieldCheck size={28} />
        <h2>غير مصرح بالوصول</h2>
        <p>هذا القسم متاح لحسابات المطورين النشطة فقط.</p>
        <button
          className="button button-secondary"
          onClick={() => navigate("/dashboard")}
        >
          العودة للوحة التحكم
        </button>
      </section>
    );
  if (loading)
    return (
      <div className="admin-loading">
        <RefreshCw className="admin-spin" size={22} /> جارٍ تحميل بيانات
        الإدارة...
      </div>
    );

  if (view === "organizations") {
    const active = organizations.filter((o) => o.isActive).length;
    return (
      <>
        <PageTitle
          eyebrow="إدارة المنصة"
          title="إدارة المؤسسات"
          description="إنشاء المؤسسات وإدارة حساباتها وحالة الوصول."
          action={
            <button
              className="button button-primary"
              onClick={() => setModal("create")}
            >
              <Plus size={15} /> إنشاء مؤسسة
            </button>
          }
        />
        <div className="admin-stats">
          <article>
            <span className="admin-stat-icon">
              <Building2 size={18} />
            </span>
            <div>
              <p style={{ fontWeight: 'bold' }}>إجمالي المؤسسات</p>
              <strong>{organizations.length}</strong>
            </div>
          </article>
          <article>
            <span className="admin-stat-icon green">
              <Check size={18} />
            </span>
            <div>
              <p style={{ fontWeight: 'bold' }}>المؤسسات النشطة</p>
              <strong>{active}</strong>
            </div>
          </article>
          <article>
            <span className="admin-stat-icon muted">
              <Users size={18} />
            </span>
            <div>
              <p  style={{ fontWeight: 'bold' }}>المؤسسات غير النشطة</p>
              <strong>{organizations.length - active}</strong>
            </div>
          </article>
        </div>
        <section className="filter-panel admin-filter-panel">
          <div className="search-field">
            <Search size={15} />
            <input
              placeholder="ابحث باسم المؤسسة أو الكود..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <label className="admin-check">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
            />{" "}
            عرض المؤسسات غير النشطة
          </label>
          <button
            className="button button-secondary"
            onClick={() => void loadOrganizations()}
          >
            <RefreshCw size={14} /> تحديث
          </button>
        </section>
        <section className="panel admin-table-panel">
          <div className="list-heading">
            <div>
              <h2>المؤسسات</h2>
              <p>{visibleOrganizations.length} مؤسسة</p>
            </div>
          </div>
          {visibleOrganizations.length ? (
            <div className="admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>المؤسسة</th>
                    <th>الكود</th>
                    <th>عدد المستخدمين</th>
                    <th>تاريخ الإنشاء</th>
                    <th>الحالة</th>
                    <th>الإجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleOrganizations.map((o) => (
                    <tr
                      key={o.id}
                      className="admin-organization-row"
                      onClick={() => navigate(`/admin/organizations/${o.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          navigate(`/admin/organizations/${o.id}`);
                        }
                      }}
                      tabIndex={0}
                      role="link"
                      aria-label={`عرض تفاصيل المؤسسة ${o.name}`}
                    >
                      <td>
                        <strong>{o.name}</strong>
                        <small className="admin-subline">
                          رقم المؤسسة: {o.id}
                        </small>
                      </td>
                      <td dir="ltr">{o.code}</td>
                      <td>{o.usersCount ?? 0}</td>
                      <td>{dateText(o.createdAt)}</td>
                      <td>
                        <StatusPill active={o.isActive} />
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            className="icon-button"
                            title="عرض التفاصيل"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/admin/organizations/${o.id}`);
                            }}
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            className="icon-button"
                            title="تعديل"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOrganization(o);
                              setModal("edit");
                            }}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            className="icon-button"
                            title={o.isActive ? "تعطيل" : "تفعيل"}
                            onClick={(e) => {
                              e.stopPropagation();
                              void toggleOrganization(o);
                            }}
                          >
                            <Power size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              {organizations.length
                ? "لا توجد نتائج مطابقة."
                : "لا توجد مؤسسات حتى الآن. أنشئ أول مؤسسة للبدء."}
            </div>
          )}
        </section>
        {modal === "create" && (
          <OrganizationForm
            onClose={() => setModal(null)}
            onSaved={() => void loadOrganizations()}
            onForbidden={() => setAccessDenied(true)}
          />
        )}
        {modal === "edit" && organization && (
          <OrganizationForm
            organization={organization}
            onClose={() => {
              setModal(null);
              setOrganization(null);
            }}
            onSaved={() => void loadOrganizations()}
            onForbidden={() => setAccessDenied(true)}
          />
        )}
      </>
    );
  }

 
if (view === "organization") {
  if (!organization)
    return (
      <div className="admin-empty-error">
        <CircleAlert />
        تعذر العثور على المؤسسة.
        <Link to="/admin/organizations">العودة للمؤسسات</Link>
      </div>
    );

  const activeUsers = users.filter((u) => u.isActive).length;
  const inactiveUsers = users.length - activeUsers;

  return (
    <div className="organization-details-page" dir="rtl">
      {/* Breadcrumb */}
      <div className="organization-breadcrumb">
        <button
          className="text-link"
          onClick={() => navigate("/admin/organizations")}
        >
          المؤسسات
        </button>
        <ArrowRight size={14} />
        <span>تفاصيل المؤسسة</span>
      </div>

      {/* Organization Hero */}
      <section className="organization-hero">
        <div className="organization-hero-info">
          <div className="organization-avatar">
            <Building2 size={30} />
          </div>

          <div className="organization-heading">
            <span className="organization-eyebrow">
              تفاصيل المؤسسة
            </span>

            <h1>{organization.name}</h1>

            <div className="organization-meta">
              <span dir="ltr">{organization.code}</span>
              <span className="organization-meta-dot" />
              <span>رقم المؤسسة: {organization.id}</span>
            </div>

            <StatusPill active={organization.isActive} />
          </div>
        </div>

        <div className="organization-hero-actions">
          <button
            className="button button-secondary"
            onClick={() => setModal("edit")}
          >
            <Pencil size={15} />
            تعديل المؤسسة
          </button>

          <button
            className="button button-primary"
            onClick={() => setModal("addUser")}
            disabled={!organization.isActive}
          >
            <Plus size={17} />
            إضافة مستخدم
          </button>
        </div>
      </section>

      {/* Statistics */}
      {/* <section className="organization-stats">

        <article className="organization-stat-card">
          <div className="organization-stat-icon purple">
            <Users size={21} />
          </div>
          <div>
            <span>إجمالي المستخدمين</span>
            <strong>
              {organization.usersCount ?? users.length}
            </strong>
            <small>جميع الحسابات</small>
          </div>
        </article>

        <article className="organization-stat-card">
          <div className="organization-stat-icon green">
            <Check size={21} />
          </div>
          <div>
            <span>المستخدمون النشطون</span>
            <strong>{activeUsers}</strong>
            <small>حسابات فعالة</small>
          </div>
        </article>

        <article className="organization-stat-card">
          <div className="organization-stat-icon muted">
            <UserRound size={21} />
          </div>
          <div>
            <span>غير النشطين</span>
            <strong>{inactiveUsers}</strong>
            <small>حسابات معطلة</small>
          </div>
        </article>

        <article className="organization-stat-card">
          <div className="organization-stat-icon purple">
            <Building2 size={21} />
          </div>
          <div>
            <span>تاريخ الإنشاء</span>
            <strong className="organization-date">
              {dateText(organization.createdAt)}
            </strong>
            <small>تاريخ تسجيل المؤسسة</small>
          </div>
        </article>

      </section> */}

      {/* Organization Status */}
      <section className="organization-status-panel">
        <div className="organization-status-info">
          <div className="organization-status-icon">
            <Power size={19} />
          </div>

          <div>
            <strong style={{ fontSize: 20 , fontWeight: 'bold' }}>حالة المؤسسة</strong>
            <p style={{ fontSize: 15}}>
              {organization.isActive
                ? "المؤسسة نشطة ويمكن لمستخدميها تسجيل الدخول."
                : "المؤسسة غير نشطة ولا يمكن لمستخدميها استخدامها."}
            </p>
          </div>
        </div>

        <button
          className={
            organization.isActive
              ? "button organization-disable-button"
              : "button button-primary"
          }
          onClick={() => void toggleOrganization(organization)}
        >
          <Power size={15} />
          {organization.isActive
            ? "تعطيل المؤسسة"
            : "إعادة تفعيل المؤسسة"}
        </button>
      </section>

      {/* Users Section */}
      <section className="organization-users-panel">

        <div className="organization-users-heading">
          <div>
            <h2>مستخدمو المؤسسة</h2>
            <p>إدارة الحسابات والصلاحيات المتاحة للمستخدمين</p>
          </div>

          <span className="organization-users-count">
            {visibleUsers.length} مستخدم
          </span>
        </div>

        {/* Filters */}
        <div className="organization-users-toolbar">

          <div className="organization-search">
            <Search size={17} />
            <input
              placeholder="ابحث باسم المستخدم أو رقمه..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <label className="organization-inactive-filter">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(e) =>
                setIncludeInactive(e.target.checked)
              }
            />
            عرض المستخدمين غير النشطين
          </label>

          <button
            className="button button-secondary organization-refresh"
            onClick={() => void loadOrganization()}
          >
            <RefreshCw size={15} />
            تحديث
          </button>
        </div>

        {/* Users Table */}
        <div className="organization-table-wrapper">
          {visibleUsers.length ? (
            <table className="organization-users-table">
              <thead>
                <tr>
                  <th>المستخدم</th>
                  <th>تاريخ الإنشاء</th>
                  <th>آخر تسجيل دخول</th>
                  <th>الحالة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>

              <tbody>
                {visibleUsers.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="organization-user-cell">
                        <div className="organization-user-avatar">
                          <UserRound size={19} />
                        </div>

                        <div>
                          <strong>{u.username}</strong>
                          <small>رقم المستخدم: {u.id}</small>
                        </div>
                      </div>
                    </td>

                    <td>{dateText(u.createdAt)}</td>

                    <td>{dateText(u.lastLoginAt)}</td>

                    <td>
                      <StatusPill active={u.isActive} />
                    </td>

                    <td>
                      <div className="organization-user-actions">

                        <button
                          className="organization-action"
                          title="عرض التفاصيل"
                          onClick={() => {
                            setSelectedUser(u);
                            setModal("viewUser");
                          }}
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          className="organization-action"
                          title="تعديل اسم المستخدم"
                          onClick={() => {
                            setSelectedUser(u);
                            setModal("editUser");
                          }}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="organization-action"
                          title="إعادة تعيين كلمة المرور"
                          onClick={() => {
                            setSelectedUser(u);
                            setModal("password");
                          }}
                        >
                          <KeyRound size={17} />
                        </button>

                        <button
                          className={`organization-action ${
                            u.isActive ? "danger" : "success"
                          }`}
                          title={u.isActive ? "تعطيل" : "تفعيل"}
                          onClick={() => void toggleUser(u)}
                        >
                          <Power size={17} />
                        </button>

                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="organization-empty">
              <Users size={34} />
              <strong>لا يوجد مستخدمون</strong>
              <p>
                لا توجد حسابات مطابقة لعملية البحث الحالية.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Existing Modals */}
      {modal === "edit" && (
        <OrganizationForm
          organization={organization}
          onClose={() => setModal(null)}
          onSaved={() => void loadOrganization()}
          onForbidden={() => setAccessDenied(true)}
        />
      )}

      {modal === "addUser" && (
        <UserForm
          organizationId={organization.id}
          onClose={() => setModal(null)}
          onSaved={() => void loadOrganization()}
          onForbidden={() => setAccessDenied(true)}
        />
      )}

      {modal === "viewUser" && selectedUser && (
        <Modal
          title="تفاصيل المستخدم"
          subtitle={`رقم المستخدم: ${selectedUser.id}`}
          onClose={() => setModal(null)}
          wide
        >
          <div className="admin-user-view-top">
            <div className="admin-user-avatar"><UserRound size={28} /></div>
            <div className="admin-user-info">
              <h2>{selectedUser.username}</h2>
              <p>{selectedUser.organization?.name ?? organization.name}</p>
              <StatusPill active={selectedUser.isActive} />
            </div>
          </div>
          <div className="admin-detail-grid admin-user-metadata">
            <article><small>المؤسسة</small><strong>{selectedUser.organization?.name ?? organization.name}</strong></article>
            <article><small>تاريخ الإنشاء</small><strong>{dateText(selectedUser.createdAt)}</strong></article>
            <article><small>آخر تحديث</small><strong>{dateText(selectedUser.updatedAt)}</strong></article>
            <article><small>آخر تسجيل دخول</small><strong>{dateText(selectedUser.lastLoginAt)}</strong></article>
          </div>
          <div className="admin-modal-actions admin-user-view-actions">
            <div className="admin-user-view-primary-actions">
              <button className="button button-secondary" onClick={() => setModal("editUser")}><Pencil size={16} /> تعديل الاسم</button>
              <button className="button button-secondary" onClick={() => setModal("password")}><KeyRound size={16} /> إعادة تعيين كلمة المرور</button>
            </div>
            <button
              className={`button admin-user-danger-action${selectedUser.isActive ? "" : " admin-user-reactivate-action"}`}
              onClick={async () => {
                const next = !selectedUser.isActive;
                if (!window.confirm(next ? "إعادة تفعيل هذا المستخدم؟" : "تعطيل هذا المستخدم وإبطال جلساته الحالية؟")) return;
                try {
                  const updated = await updateAdminUserStatus(selectedUser.id, next);
                  setSelectedUser(updated);
                  await loadOrganization();
                  toast.success(next ? "تم تفعيل المستخدم." : "تم تعطيل المستخدم.");
                } catch (err) {
                  if (err instanceof ApiError && err.status === 403) setAccessDenied(true);
                  toast.error(errorText(err));
                }
              }}
            ><Power size={16} /> {selectedUser.isActive ? "تعطيل المستخدم" : "إعادة التفعيل"}</button>
          </div>
        </Modal>
      )}

      {(modal === "editUser" || modal === "password") &&
        selectedUser && (
          <UserEditModal
            user={selectedUser}
            mode={modal === "password" ? "password" : "edit"}
            onClose={() => setModal(null)}
            onSaved={() => void loadOrganization()}
            onForbidden={() => setAccessDenied(true)}
          />
        )}
    </div>
  );
}

  if (!selectedUser)
    return (
      <div className="admin-empty-error">
        تعذر العثور على المستخدم.{" "}
        <Link to="/admin/organizations">العودة للمؤسسات</Link>
      </div>
    );
  return (
    <>
      <div className="admin-backline">
        <button
          className="text-link"
          onClick={() =>
            navigate(`/admin/organizations/${selectedUser.organizationId}`)
          }
        >
          <ArrowRight size={14} /> العودة إلى المؤسسة
        </button>
      </div>
      <PageTitle
        eyebrow="تفاصيل المستخدم"
        title={selectedUser.username}
        description={`رقم المستخدم: ${selectedUser.id}`}
        action={
          <>
            <button
              className="button button-secondary"
              onClick={() => setModal("editUser")}
            >
              <Pencil size={14} /> تعديل الاسم
            </button>
            <button
              className="button button-primary"
              onClick={() => setModal("password")}
            >
              <KeyRound size={14} /> إعادة تعيين كلمة المرور
            </button>
          </>
        }
      />
      <section className="admin-user-card">
        <div className="admin-user-avatar">
          <UserRound size={26} />
        </div>
        <div className="admin-user-info">
          <h2>{selectedUser.username}</h2>
          <p>
            {selectedUser.organization?.name ??
              `المؤسسة رقم ${selectedUser.organizationId}`}
          </p>
          <StatusPill active={selectedUser.isActive} />
        </div>
        <button
          className="button button-secondary"
          onClick={async () => {
            const next = !selectedUser.isActive;
            if (
              !window.confirm(
                next
                  ? "إعادة تفعيل هذا المستخدم؟"
                  : "تعطيل هذا المستخدم وإبطال جلساته الحالية؟",
              )
            )
              return;
            try {
              const updated = await updateAdminUserStatus(
                selectedUser.id,
                next,
              );
              setSelectedUser(updated);
              toast.success("تم تحديث حالة المستخدم.");
            } catch (err) {
              if (err instanceof ApiError && err.status === 403)
                setAccessDenied(true);
              toast.error(errorText(err));
            }
          }}
        >
          <Power size={14} />
          {selectedUser.isActive ? "تعطيل المستخدم" : "إعادة التفعيل"}
        </button>
      </section>
      <section className="admin-detail-grid admin-user-metadata">
        <article>
          <small>المؤسسة</small>
          <strong>
            {selectedUser.organization?.name ??
              `#${selectedUser.organizationId}`}
          </strong>
        </article>
        <article>
          <small>تاريخ الإنشاء</small>
          <strong>{dateText(selectedUser.createdAt)}</strong>
        </article>
        <article>
          <small>آخر تحديث</small>
          <strong>{dateText(selectedUser.updatedAt)}</strong>
        </article>
        <article>
          <small>آخر تسجيل دخول</small>
          <strong>{dateText(selectedUser.lastLoginAt)}</strong>
        </article>
      </section>
      {modal === "editUser" && (
        <UserEditModal
          user={selectedUser}
          mode="edit"
          onClose={() => setModal(null)}
          onSaved={() => void loadUser()}
          onForbidden={() => setAccessDenied(true)}
        />
      )}
      {modal === "password" && (
        <UserEditModal
          user={selectedUser}
          mode="password"
          onClose={() => setModal(null)}
          onSaved={() => void loadUser()}
          onForbidden={() => setAccessDenied(true)}
        />
      )}
    </>
  );
}
