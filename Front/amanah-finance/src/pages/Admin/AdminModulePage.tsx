import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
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
  EyeOff,
  KeyRound,
  ImagePlus,
  Upload,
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
import { ApiError, getApiAssetUrl } from "../../services/api/api";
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
import { useAuth } from "../../context/AuthContext";

import { useLanguage } from "../../context/LanguageContext";
const dateText = (value: string | null | undefined, locale: string) =>
  value
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(
        new Date(value),
      )
    : "—";

function errorText(error: unknown, isEnglish = false) {
  if (error instanceof ApiError) {
    if (error.status === 403)
      return isEnglish ? "You are not authorized to access organization and user management." : "ليس لديك صلاحية الوصول إلى إدارة المؤسسات والمستخدمين.";
    if (error.status === 404)
      return isEnglish ? "The requested record was not found. Refresh and try again." : "السجل المطلوب غير موجود. حدّث البيانات وحاول مرة أخرى.";
    if (error.status === 409)
      return (
        error.message || (isEnglish ? "A data conflict occurred or the status cannot be changed." : "يوجد تعارض في البيانات أو لا يمكن تنفيذ تغيير الحالة.")
      );
    if (error.status === 400) return error.message || (isEnglish ? "Please check the entered information." : "راجع البيانات المدخلة.");
  }
  return error instanceof Error ? error.message : (isEnglish ? "An unexpected error occurred." : "حدث خطأ غير متوقع.");
}

function Modal({
  title,
  subtitle,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const { language } = useLanguage();
  const isEnglish = language === "en";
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
            <span className="eyebrow">{isEnglish ? "Platform Management" : "إدارة المنصة"}</span>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button
            className="icon-button"
            type="button"
            onClick={onClose}
            aria-label={isEnglish ? "Close" : "إغلاق"}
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
  hint?: ReactNode;
}) {
  const { language } = useLanguage();
  const isEnglish = language === "en";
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

const getPasswordRules = (password: string) => ({
  minLength: password.length >= 8,
  uppercase: /[A-Z]/.test(password),
  lowercase: /[a-z]/.test(password),
  number: /[0-9]/.test(password),
  special: /[^A-Za-z0-9\s]/.test(password),
});

function PasswordField({
  label,
  value,
  onChange,
  showRequirements = true,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  showRequirements?: boolean;
}) {
  const { language } = useLanguage();
  const isEnglish = language === "en";
  const [visible, setVisible] = useState(false);
  const rules = getPasswordRules(value);
  const requirements = [
    { valid: rules.minLength, en: "8 characters minimum", ar: "8 أحرف على الأقل" },
    { valid: rules.uppercase, en: "Uppercase letter (A-Z)", ar: "حرف إنجليزي كبير (A-Z)" },
    { valid: rules.lowercase, en: "Lowercase letter (a-z)", ar: "حرف إنجليزي صغير (a-z)" },
    { valid: rules.number, en: "One number (0-9)", ar: "رقم واحد على الأقل (0-9)" },
    { valid: rules.special, en: "Special character (!@#$)", ar: "رمز خاص واحد على الأقل (!@#$)" },
  ];

  return (
    <div className="admin-password-field">
      <label className="admin-field-label">
        {label}
        <b>*</b>
      </label>

      <div className="admin-password-input-wrapper">
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          placeholder={isEnglish ? "Enter your password" : "أدخل كلمة المرور"}
          dir="ltr"
style={{ textAlign: "left" }}
        />

        <button
          type="button"
          className="password-toggle"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={
            visible
              ? isEnglish ? "Hide password" : "إخفاء كلمة المرور"
              : isEnglish ? "Show password" : "إظهار كلمة المرور"
          }
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>

      {showRequirements && (
        <div
          className="password-requirements-compact"
          aria-label={isEnglish ? "Password requirements" : "شروط كلمة المرور"}
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "6px",
            marginTop: "9px",
            padding: "8px",
            border: "1px solid var(--border, #E8E0F0)",
            borderRadius: "10px",
            background: "var(--surface-soft, #FAF8FC)",
          }}
        >
          {requirements.map((rule, index) => (
            <span
              key={index}
              className={rule.valid ? "password-rule-compact valid" : "password-rule-compact"}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                padding: "4px 7px",
                borderRadius: "6px",
                border: "1px solid",
                borderColor: rule.valid ? "#B8DCC8" : "#E8E0F0",
                background: rule.valid ? "#F0FAF4" : "#FFFFFF",
                color: rule.valid ? "#267548" : "var(--text-muted, #81788A)",
                fontSize: "10px",
                lineHeight: 1.4,
                whiteSpace: "nowrap",
              }}
            >
              {rule.valid ? <Check size={11} /> : <X size={11} />}
              <span>{isEnglish ? rule.en : rule.ar}</span>
            </span>
          ))}
        </div>
      )}
    </div>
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
  onSaved: (updated?: AdminOrganization) => void;
  onForbidden?: () => void;
}) {
  const { user, updateUser } = useAuth();
  const { language } = useLanguage();
  const isEnglish = language === "en";
  const creating = !organization;
  const [code, setCode] = useState(organization?.code ?? "");
  const [name, setName] = useState(organization?.name ?? "");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const currentLogoUrl = getApiAssetUrl(organization?.logoUrl ?? organization?.logo);

  useEffect(() => {
    if (!logoFile) {
      setLogoPreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(logoFile);
    setLogoPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [logoFile]);

  const handleLogoChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
     toast.error(
    isEnglish
      ? "Please select a valid image file."
      : "من فضلك اختاري ملف صورة صالح."
  );
      event.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
       toast.error(
    isEnglish
      ? "Logo size must not exceed 2 MB."
      : "حجم الشعار يجب ألا يتجاوز 2 ميجابايت."
  );
      event.target.value = "";
      return;
    }
    setLogoFile(file);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (creating && !Object.values(getPasswordRules(password)).every(Boolean)) {
      toast.error(
        isEnglish
          ? "Please enter a strong password that meets all requirements."
          : "يرجى إدخال كلمة مرور قوية تستوفي جميع الشروط.",
      );
      return;
    }
    setSaving(true);
    try {
      if (creating) {
        const body: CreateOrganizationRequest = {
          code: code.trim(),
          name: name.trim(),
          adminUser: { username: username.trim().toLowerCase(), password },
        };
        await createOrganization(body);
        toast.success(isEnglish ?"تم إنشاء المؤسسة والحساب الأول بنجاح." : "Organization and first account created successfully.");
      } else {
        const updatedOrganization = await updateOrganization(organization.id, {
          code: code.trim(),
          name: name.trim(),
          ...(logoFile ? { logo: logoFile } : {}),
        });
        // Keep the API response in React state immediately; do not wait for a
        // list refetch (the list endpoint may omit logoUrl).
        const savedLogoUrl = updatedOrganization.logoUrl ?? updatedOrganization.logo;
        const savedOrganization: AdminOrganization = {
          ...organization,
          ...updatedOrganization,
          ...(savedLogoUrl ? { logoUrl: savedLogoUrl, logo: savedLogoUrl } : {}),
        };

        // If this is the organization currently shown in the developer's
        // sidebar, synchronize the authenticated profile as well.
        if (savedLogoUrl && user?.organizationId === organization.id) {
          updateUser({
            organizationLogo: savedLogoUrl,
            organization: {
              id: organization.id,
              name: savedOrganization.name,
              code: savedOrganization.code,
              logo: savedLogoUrl,
            },
          });
        }

        toast.success(isEnglish ? "تم تحديث بيانات المؤسسة." : "Organization details updated.");
        onSaved(savedOrganization);
        onClose();
        return;
      }
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) onForbidden?.();
      toast.error(errorText(err, isEnglish));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      title={creating ? "إنشاء مؤسسة جديدة" : "تعديل المؤسسة"}
subtitle={
  <span style={{ fontSize: "12px" }}>
    {creating
      ? "أدخل بيانات المؤسسة وأنشئ أول حساب مستخدم لها."
      : "يمكن تعديل كود المؤسسة واسمها وشعارها."}
  </span>
}
      onClose={onClose}
    >
      <form className="admin-form" onSubmit={submit}>
        <div className="admin-form-section">
         <h3 style={{ fontSize: '20px' }}>
  <Building2 size={24} /> 
  بيانات المؤسسة
</h3>

        <Field 
  label={isEnglish ? "Organization Code" : "كود المؤسسة"}
  value={code}
  onChange={setCode}
  required
  maxLength={20}
  hint={
    <span className="text-base" style={{ fontSize: '12px' }}>
      {isEnglish ? "1 to 20 characters." : "من 1 إلى 20 حرفاً."}
    </span>
  }
/>

          <Field
            label={isEnglish ? "Organization Name" : "اسم المؤسسة"}
            value={name}
            onChange={setName}
            required
            maxLength={150}
          />
          {!creating && (
            <div className="admin-organization-logo-field">
              <span style={{fontSize: 15}} className="admin-organization-logo-label">{isEnglish ? "Organization Logo" : "شعار المؤسسة"}</span>
              <div className="admin-organization-logo-control">
                <div className="admin-organization-logo-preview">
                  {logoPreview || currentLogoUrl ? (
                    <img src={logoPreview ?? currentLogoUrl} alt={isEnglish ? "Organization Logo" : "شعار المؤسسة"} />
                  ) : (
                    <ImagePlus size={25} />
                  )}
                </div>
                <div className="admin-organization-logo-actions">
                  <strong style={{fontSize: 13}}>{logoFile ? "تم اختيار شعار جديد" : "الشعار الحالي"}</strong>
                  <small style={{fontSize: 10}}>{logoFile?.name ?? "اختاري صورة PNG أو JPG لتغيير الشعار"}</small>
                  <label className="admin-organization-logo-upload" htmlFor="admin-organization-logo">
                    <Upload size={15} />
                    {logoFile ? "اختيار صورة أخرى" : "تغيير الشعار"}
                  </label>
                  {logoFile && (
                    <button type="button" className="admin-organization-logo-remove" onClick={() => setLogoFile(null)} disabled={saving}>
                      <X size={13} /> إزالة الاختيار
                    </button>
                  )}
                  <small style={{fontSize: 10}}>{isEnglish ? "Maximum size: 2 MB." : "الحد الأقصى 2 ميجابايت."}</small>
                </div>
                <input
                  id="admin-organization-logo"
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp"
                  onChange={handleLogoChange}
                  disabled={saving}
                  hidden
                />
              </div>
            </div>
          )}
        </div>
        {creating && (
          <div className="admin-form-section">
            <h3 style={{ fontSize: '20px' }}>
              <UserRound size={16} /> الحساب الأول
            </h3>
          <Field
  label={isEnglish ? "Username" : "اسم المستخدم"}
  value={username}
  onChange={setUsername}
  required
  maxLength={50}
  hint={
    <span style={{ fontSize: "12px" }}>
      {isEnglish
        ? "Username will be converted to lowercase."
        : "سيتم تحويل اسم المستخدم إلى أحرف صغيرة."}
    </span>
  }
/>
<PasswordField
  label={isEnglish ? "Password" : "كلمة المرور"}
  value={password}
  onChange={setPassword}
/>

          </div>
        )}
        <div className="admin-modal-actions">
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
          <button
            type="button"
            className="button button-secondary"
            onClick={onClose}
            disabled={saving}
          >
            إلغاء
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
  const { language } = useLanguage();
  const isEnglish = language === "en";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const isStrongPassword = Object.values(getPasswordRules(password)).every(Boolean);

  const submit = async (e: FormEvent) => {
    e.preventDefault();

    if (!isStrongPassword) {
      toast.error(
        isEnglish
          ? "Please enter a strong password that meets all requirements."
          : "يرجى إدخال كلمة مرور قوية تستوفي جميع الشروط.",
      );
      return;
    }

    setSaving(true);
    try {
      await createOrganizationUser(organizationId, {
        username: username.trim().toLowerCase(),
        password,
      });

      toast.success(
        isEnglish ? "User added successfully." : "تمت إضافة المستخدم بنجاح.",
      );
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) onForbidden?.();
      toast.error(errorText(err, isEnglish));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={isEnglish ? "Add User" : "إضافة مستخدم"}
      subtitle={
        isEnglish
          ? "The user will be created under the selected organization."
          : "سيتم إنشاء المستخدم داخل المؤسسة المحددة."
      }
      onClose={onClose}
    >
      <form className="admin-form" onSubmit={submit}>
        <Field
          label={isEnglish ? "Username" : "اسم المستخدم"}
          value={username}
          onChange={setUsername}
          required
          maxLength={50}
        />

        <PasswordField
          label={isEnglish ? "Password" : "كلمة المرور"}
          value={password}
          onChange={setPassword}
        />

        <div className="admin-modal-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={onClose}
            disabled={saving}
          >
            {isEnglish ? "Cancel" : "إلغاء"}
          </button>

          <button
            type="submit"
            className="button button-primary"
            disabled={saving || !isStrongPassword || !username.trim()}
          >
            {saving
              ? isEnglish ? "Adding..." : "جارٍ الإضافة..."
              : isEnglish ? "Add User" : "إضافة المستخدم"}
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
  const { language } = useLanguage();
  
  const isEnglish = language === "en";
  const [username, setUsername] = useState(user.username);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);
  const isStrongPassword = Object.values(getPasswordRules(password)).every(Boolean);
  const passwordsMatch = confirm.length > 0 && password === confirm;
  const passwordsMismatch = confirm.length > 0 && password !== confirm;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === "password" && !isStrongPassword) {
      toast.error(
        isEnglish
          ? "Please enter a strong password that meets all requirements."
          : "يرجى إدخال كلمة مرور قوية تستوفي جميع الشروط.",
      );
      return;
    }
    if (mode === "password" && password !== confirm) {
      toast.error(
        isEnglish
          ? "Passwords do not match."
          : "كلمتا المرور غير متطابقتين.",
      );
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
    ? isEnglish
      ? "Username updated."
      : "تم تحديث اسم المستخدم."
    : isEnglish
      ? "Password changed and active sessions revoked."
      : "تم تغيير كلمة المرور وإبطال الجلسات الحالية."
);
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) onForbidden?.();
      toast.error(errorText(err, isEnglish));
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
            label={isEnglish ? "Username" : "اسم المستخدم"}
            value={username}
            onChange={setUsername}
            required
            maxLength={50}
          />
        ) : (
          <>
            <PasswordField
              label={isEnglish ? "New Password" : "كلمة المرور الجديدة"}
              value={password}
              onChange={setPassword}
            />
            <div className="confirm-password-group">
              <PasswordField
                label={isEnglish ? "Confirm Password" : "تأكيد كلمة المرور"}
                value={confirm}
                onChange={setConfirm}
                showRequirements={false}
              />

              {passwordsMatch && (
                <div className="password-match-message success" role="status">
                  <Check size={15} />
                  <span>
                    {isEnglish
                      ? "Passwords match."
                      : "كلمتا المرور متطابقتان."}
                  </span>
                </div>
              )}

              {passwordsMismatch && (
                <div className="password-match-message error" role="alert">
                  <X size={15} />
                  <span>
                    {isEnglish
                      ? "Passwords do not match."
                      : "كلمتا المرور غير متطابقتين."}
                  </span>
                </div>
              )}
            </div>
          </>
        )}
        <div className="admin-modal-actions">
            <button
            type="submit"
            className="button button-primary"
            disabled={
              saving ||
              (mode === "password" &&
                (!isStrongPassword || !confirm || !passwordsMatch))
            }
          >
            {saving
              ? isEnglish
                ? "Processing..."
                : "جارٍ التنفيذ..."
              : isEnglish
                ? "Confirm"
                : "تأكيد"}
          </button>
          <button
            type="button"
            className="button button-secondary"
            onClick={onClose}
            disabled={saving}
          >
            إلغاء
          </button>
      
        </div>
      </form>
    </Modal>
  );
}

function StatusPill({ active }: { active: boolean }) {
  const { language } = useLanguage();
  const isEnglish = language === "en";
  return (
    <span className={`admin-status ${active ? "is-active" : "is-inactive"}`}>
      <i />
      {active ? (isEnglish ? "Active" : "نشط") : (isEnglish ? "Inactive" : "غير نشط")}
    </span>
  );
}

export default function AdminModulePage({
  view,
}: {
  view: "organizations" | "organization" | "user";
}) {
  const { language } = useLanguage();
  const isEnglish = language === "en";
  const dateLocale = isEnglish ? "en-US" : "ar-EG";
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
      const freshOrganizations = await getOrganizations(true);
      setOrganizations((current) => freshOrganizations.map((fresh) => {
        const previous = current.find((item) => item.id === fresh.id);
        return {
          ...fresh,
          logoUrl: fresh.logoUrl ?? previous?.logoUrl,
          logo: fresh.logo ?? fresh.logoUrl ?? previous?.logo ?? previous?.logoUrl,
        };
      }));
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) setAccessDenied(true);
      toast.error(errorText(err, isEnglish));
    } finally {
      setLoading(false);
    }
  }, [isEnglish]);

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
      toast.error(errorText(err, isEnglish));
    } finally {
      setLoading(false);
    }
  }, [organizationId, isEnglish]);

  const loadUser = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setAccessDenied(false);
    try {
      setSelectedUser(await getAdminUser(Number(userId)));
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) setAccessDenied(true);
      toast.error(errorText(err, isEnglish));
    } finally {
      setLoading(false);
    }
  }, [userId, isEnglish]);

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
      toast.success(next ? (isEnglish ? "Organization activated." : "تم تفعيل المؤسسة.") : (isEnglish ? "Organization deactivated." : "تم تعطيل المؤسسة."));
      if (view === "organizations") await loadOrganizations();
      else await loadOrganization();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) setAccessDenied(true);
      toast.error(errorText(err, isEnglish));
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
      toast.success(next ? (isEnglish ? "User activated." : "تم تفعيل المستخدم.") : (isEnglish ? "User deactivated." : "تم تعطيل المستخدم."));
      await loadOrganization();
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) setAccessDenied(true);
      toast.error(errorText(err, isEnglish));
    }
  };

  if (accessDenied)
    return (
      <section className="admin-empty-error">
        <ShieldCheck size={28} />
        <h2>{isEnglish ? "Access Denied" : "غير مصرح بالوصول"}</h2>
        <p>{isEnglish ? "This section is available to active developer accounts only." : "هذا القسم متاح لحسابات المطورين النشطة فقط."}</p>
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
          eyebrow={isEnglish ? "Platform Management" : "إدارة المنصة"}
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
              <p style={{ fontWeight: 'bold' }}>{isEnglish ? "Total Organizations" : "إجمالي المؤسسات"}</p>
              <strong>{organizations.length}</strong>
            </div>
          </article>
          <article>
            <span className="admin-stat-icon green">
              <Check size={18} />
            </span>
            <div>
              <p style={{ fontWeight: 'bold' }}>{isEnglish ? "Active Organizations" : "المؤسسات النشطة"}</p>
              <strong>{active}</strong>
            </div>
          </article>
          <article>
            <span className="admin-stat-icon muted">
              <Users size={18} />
            </span>
            <div>
              <p  style={{ fontWeight: 'bold' }}>{isEnglish ? "Inactive Organizations" : "المؤسسات غير النشطة"}</p>
              <strong>{organizations.length - active}</strong>
            </div>
          </article>
        </div>
        <section className="filter-panel admin-filter-panel">
          <div className="search-field">
            <Search size={15} />
            <input
              placeholder={isEnglish ? "Search by organization name or code..." : "ابحث باسم المؤسسة أو الكود..."}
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
              <h2>{isEnglish ? "Organizations" : "المؤسسات"}</h2>
             <p style={{ fontWeight: "bold", fontSize: 13 }}>
  {visibleOrganizations.length}{' '}مؤسسة
</p>

            </div>
          </div>
          {visibleOrganizations.length ? (
            <div
              className="admin-table-scroll"
              style={{
                width: "100%",
                overflowX: "auto",
                WebkitOverflowScrolling: "touch",
              }}
            >
              <table
                className="admin-table"
                dir={isEnglish ? "ltr" : "rtl"}
                style={{
                  width: "100%",
                  minWidth: 900,
                  tableLayout: "fixed",
                  borderCollapse: "collapse",
                }}
              >
                <colgroup>
                  <col style={{ width: "25%" }} />
                  <col style={{ width: "17%" }} />
                  <col style={{ width: "12%" }} />
                  <col style={{ width: "19%" }} />
                  <col style={{ width: "13%" }} />
                  <col style={{ width: "14%" }} />
                </colgroup>
                <thead>
                  <tr>
                    <th style={{ textAlign: "start", padding: "18px 20px" }}>
                      {isEnglish ? "Organization" : "المؤسسة"}
                    </th>
                    <th style={{ textAlign: "center", padding: "18px 12px" }}>
                      {isEnglish ? "Code" : "الكود"}
                    </th>
                    <th style={{ textAlign: "center", padding: "18px 12px" }}>
                      {isEnglish ? "Users" : "عدد المستخدمين"}
                    </th>
                    <th style={{ textAlign: "center", padding: "18px 12px" }}>
                      {isEnglish ? "Created At" : "تاريخ الإنشاء"}
                    </th>
                    <th style={{ textAlign: "center", padding: "18px 12px" }}>
                      {isEnglish ? "Status" : "الحالة"}
                    </th>
                    <th style={{ textAlign: "center", padding: "18px 12px" }}>
                      {isEnglish ? "Actions" : "الإجراءات"}
                    </th>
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
                      aria-label={`${isEnglish ? "View organization" : "عرض تفاصيل المؤسسة"} ${o.name}`}
                    >
                      <td
                        style={{
                          textAlign: "start",
                          verticalAlign: "middle",
                          padding: "20px",
                          whiteSpace: "normal",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "flex-start",
                            gap: 7,
                            minWidth: 0,
                          }}
                        >
                          <strong style={{ display: "block", lineHeight: 1.4 }}>
                            {o.name}
                          </strong>
                          <small
                            className="admin-subline"
                            style={{ display: "block", lineHeight: 1.4 }}
                          >
                            {isEnglish ? `Organization ID: ${o.id}` : `رقم المؤسسة: ${o.id}`}
                          </small>
                        </div>
                      </td>
                      <td
                        dir="ltr"
                        style={{
                          textAlign: "center",
                          verticalAlign: "middle",
                          padding: "20px 12px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {o.code}
                      </td>
                      <td
                        style={{
                          textAlign: "center",
                          verticalAlign: "middle",
                          padding: "20px 12px",
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {o.usersCount ?? 0}
                      </td>
                      <td
                        style={{
                          textAlign: "center",
                          verticalAlign: "middle",
                          padding: "20px 12px",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {dateText(o.createdAt, dateLocale)}
                      </td>
                      <td style={{ textAlign: "center", verticalAlign: "middle", padding: "20px 12px" }}>
                        <div style={{ display: "flex", justifyContent: "center" }}>
                          <StatusPill active={o.isActive} />
                        </div>
                      </td>
                      <td style={{ textAlign: "center", verticalAlign: "middle", padding: "20px 12px" }}>
                        <div
                          className="admin-row-actions"
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 12,
                            whiteSpace: "nowrap",
                          }}
                        >
                          <button
                            className="icon-button"
                            type="button"
                            title={isEnglish ? "View Details" : "عرض التفاصيل"}
                            aria-label={isEnglish ? "View Details" : "عرض التفاصيل"}
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/admin/organizations/${o.id}`);
                            }}
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            className="icon-button"
                            type="button"
                            title={isEnglish ? "Edit" : "تعديل"}
                            aria-label={isEnglish ? "Edit" : "تعديل"}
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
                            type="button"
                            title={o.isActive ? (isEnglish ? "Deactivate" : "تعطيل") : (isEnglish ? "Activate" : "تفعيل")}
                            aria-label={o.isActive ? (isEnglish ? "Deactivate" : "تعطيل") : (isEnglish ? "Activate" : "تفعيل")}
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
            onSaved={(updated) => {
              if (updated) {
                setOrganizations((current) => current.map((item) =>
                  item.id === updated.id ? { ...item, ...updated } : item,
                ));
              }
              void loadOrganizations();
            }}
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
        <Link to="/admin/organizations">{isEnglish ? "Back to Organizations" : "العودة للمؤسسات"}</Link>
      </div>
    );

  const activeUsers = users.filter((u) => u.isActive).length;
  const inactiveUsers = users.length - activeUsers;

  return (
    <div className="organization-details-page" dir={language === "en" ? "ltr" : "rtl"}>
      {/* Breadcrumb */}
      <div className="organization-breadcrumb">
        <button
          className="text-link"
          onClick={() => navigate("/admin/organizations")}
        >
          المؤسسات
        </button>
        <ArrowRight size={14} />
        {/* <span>{isEnglish ? "Organization Details" : "تفاصيل المؤسسة"}</span> */}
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
  <span>
    {isEnglish
      ? `Organization ID: ${organization.id}`
      : `رقم المؤسسة: ${organization.id}`}
  </span>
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
            <small>{isEnglish ? "All accounts" : "جميع الحسابات"}</small>
          </div>
        </article>

        <article className="organization-stat-card">
          <div className="organization-stat-icon green">
            <Check size={21} />
          </div>
          <div>
            <span>{isEnglish ? "Active Users" : "المستخدمون النشطون"}</span>
            <strong>{activeUsers}</strong>
            <small>{isEnglish ? "Active accounts" : "حسابات فعالة"}</small>
          </div>
        </article>

        <article className="organization-stat-card">
          <div className="organization-stat-icon muted">
            <UserRound size={21} />
          </div>
          <div>
            <span>{isEnglish ? "Inactive" : "غير النشطين"}</span>
            <strong>{inactiveUsers}</strong>
            <small>{isEnglish ? "Disabled accounts" : "حسابات معطلة"}</small>
          </div>
        </article>

        <article className="organization-stat-card">
          <div className="organization-stat-icon purple">
            <Building2 size={21} />
          </div>
          <div>
            <span>{isEnglish ? "Created At" : "تاريخ الإنشاء"}</span>
            <strong className="organization-date">
              {dateText(organization.createdAt, dateLocale)}
            </strong>
            <small>{isEnglish ? "Organization registration date" : "تاريخ تسجيل المؤسسة"}</small>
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
            <strong style={{ fontSize: 20 , fontWeight: 'bold' }}>{isEnglish ? "Organization Status" : "حالة المؤسسة"}</strong>
            <p style={{ fontSize: 15}}>
              {organization.isActive
                ? (isEnglish ? "The organization is active and its users can sign in." : "المؤسسة نشطة ويمكن لمستخدميها تسجيل الدخول.")
                : (isEnglish ? "The organization is inactive and its users cannot use it." : "المؤسسة غير نشطة ولا يمكن لمستخدميها استخدامها.")}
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
            ? (isEnglish ? "Deactivate Organization" : "تعطيل المؤسسة")
            : (isEnglish ? "Reactivate Organization" : "إعادة تفعيل المؤسسة")}
        </button>
      </section>

      {/* Users Section */}
      <section className="organization-users-panel">

        <div className="organization-users-heading">
          <div>
            <h2>{isEnglish ? "Organization Users" : "مستخدمو المؤسسة"}</h2>
            <p style={{fontSize: 13}}>{isEnglish ? "Manage user accounts and available permissions" : "إدارة الحسابات والصلاحيات المتاحة للمستخدمين"}</p>
          </div>

          <span style={{fontSize: 15}} className="organization-users-count">
            {visibleUsers.length} {isEnglish ? "users" : "مستخدم"}
          </span>
        </div>

        {/* Filters */}
        <div className="organization-users-toolbar">

          <div className="organization-search">
            <Search size={17} />
            <input
              placeholder={isEnglish ? "Search by username or user ID..." : "ابحث باسم المستخدم أو رقمه..."}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

         <label className="organization-inactive-filter">
  <input
    type="checkbox"
    checked={includeInactive}
    onChange={(e) => setIncludeInactive(e.target.checked)}
  />
  {isEnglish
    ? "Show inactive users"
    : "عرض المستخدمين غير النشطين"}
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
        <div className="organization-table-wrapper" style={{ width: "100%", overflowX: "auto" }}>
          {visibleUsers.length ? (
            <table className="organization-users-table" dir={language === "en" ? "ltr" : "rtl"} style={{ width: "100%", minWidth: 720, tableLayout: "auto", textAlign: language === "en" ? "left" : "right" }}>
              <thead>
                <tr>
                  <th>{isEnglish ? "User" : "المستخدم"}</th>
                  <th>{isEnglish ? "Created At" : "تاريخ الإنشاء"}</th>
                  <th>{isEnglish ? "Last Login" : "آخر تسجيل دخول"}</th>
                  <th>{isEnglish ? "Status" : "الحالة"}</th>
                  <th>{isEnglish ? "Actions" : "الإجراءات"}</th>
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
                         <small>
  {isEnglish
    ? `User ID: ${u.id}`
    : `رقم المستخدم: ${u.id}`}
</small>
                        </div>
                      </div>
                    </td>

                    <td>{dateText(u.createdAt, dateLocale)}</td>

                    <td>{dateText(u.lastLoginAt, dateLocale)}</td>

                    <td>
                      <StatusPill active={u.isActive} />
                    </td>

                    <td>
                      <div className="organization-user-actions">

                        <button
                          className="organization-action"
                          title={isEnglish ? "View Details" : "عرض التفاصيل"}
                          onClick={() => {
                            setSelectedUser(u);
                            setModal("viewUser");
                          }}
                        >
                          <Eye size={17} />
                        </button>

                        <button
                          className="organization-action"
                          title={isEnglish ? "Edit Username" : "تعديل اسم المستخدم"}
                          onClick={() => {
                            setSelectedUser(u);
                            setModal("editUser");
                          }}
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          className="organization-action"
                          title={isEnglish ? "Reset Password" : "إعادة تعيين كلمة المرور"}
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
                          title={u.isActive ? (isEnglish ? "Deactivate" : "تعطيل") : (isEnglish ? "Activate" : "تفعيل")}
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
              <strong>{isEnglish ? "No Users" : "لا يوجد مستخدمون"}</strong>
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
          onSaved={(updated) => {
            if (updated) setOrganization((current) => current ? { ...current, ...updated } : updated);
            void loadOrganization();
          }}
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
          title={isEnglish ? "User Details" : "تفاصيل المستخدم"}
          subtitle={`${isEnglish ? "User ID" : "رقم المستخدم"}: ${selectedUser.id}`}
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
  <article>
    <small>{isEnglish ? "Organization" : "المؤسسة"}</small>
    <strong>{selectedUser.organization?.name ?? organization.name}</strong>
  </article>

  <article>
    <small>{isEnglish ? "Created At" : "تاريخ الإنشاء"}</small>
    <strong>{dateText(selectedUser.createdAt, dateLocale)}</strong>
  </article>

  <article>
    <small>{isEnglish ? "Last Updated" : "آخر تحديث"}</small>
    <strong>{dateText(selectedUser.updatedAt, dateLocale)}</strong>
  </article>

  <article>
    <small>{isEnglish ? "Last Login" : "آخر تسجيل دخول"}</small>
    <strong>{dateText(selectedUser.lastLoginAt, dateLocale)}</strong>
  </article>
</div>
          <div className="admin-modal-actions admin-user-view-actions">
            <div className="admin-user-view-primary-actions">
              <button className="button button-secondary" onClick={() => setModal("editUser")}><Pencil size={16} /> {isEnglish ? "Edit Name" : "تعديل الاسم"}</button>
              <button className="button button-secondary" onClick={() => setModal("password")}><KeyRound size={16} /> {isEnglish ? "Reset Password" : "إعادة تعيين كلمة المرور"}</button>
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
                  toast.success(next ? (isEnglish ? "User activated." : "تم تفعيل المستخدم.") : (isEnglish ? "User deactivated." : "تم تعطيل المستخدم."));
                } catch (err) {
                  if (err instanceof ApiError && err.status === 403) setAccessDenied(true);
                  toast.error(errorText(err, isEnglish));
                }
              }}
            ><Power size={16} /> {selectedUser.isActive ? (isEnglish ? "Deactivate User" : "تعطيل المستخدم") : (isEnglish ? "Reactivate User" : "إعادة التفعيل")}</button>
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
        <Link to="/admin/organizations">{isEnglish ? "Back to Organizations" : "العودة للمؤسسات"}</Link>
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
        eyebrow={isEnglish ? "User Details" : "تفاصيل المستخدم"}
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
  toast.success(
    isEnglish
      ? "User status updated successfully."
      : "تم تحديث حالة المستخدم."
  );
} catch (err) {
  if (err instanceof ApiError && err.status === 403) {
    setAccessDenied(true);
  }

  toast.error(errorText(err, isEnglish));
}
          }}
        >
          <Power size={14} />
          {selectedUser.isActive ? (isEnglish ? "Deactivate User" : "تعطيل المستخدم") : (isEnglish ? "Reactivate User" : "إعادة التفعيل")}
        </button>
      </section>
      <section className="admin-detail-grid admin-user-metadata">
        <article>
          <small>{isEnglish ? "Organization" : "المؤسسة"}</small>
          <strong>
            {selectedUser.organization?.name ??
              `#${selectedUser.organizationId}`}
          </strong>
        </article>
        <article>
          <small>{isEnglish ? "Created At" : "تاريخ الإنشاء"}</small>
          <strong>{dateText(selectedUser.createdAt, dateLocale)}</strong>
        </article>
        <article>
          <small>{isEnglish ? "Last Updated" : "آخر تحديث"}</small>
          <strong>{dateText(selectedUser.updatedAt, dateLocale)}</strong>
        </article>
        <article>
          <small>{isEnglish ? "Last Login" : "آخر تسجيل دخول"}</small>
          <strong>{dateText(selectedUser.lastLoginAt, dateLocale)}</strong>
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