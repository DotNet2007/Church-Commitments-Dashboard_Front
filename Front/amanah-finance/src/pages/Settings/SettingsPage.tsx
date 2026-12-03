
import {
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  Building2,
  ImagePlus,
  Save,
  Upload,
  X,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { getApiAssetUrl } from "../../services/api/api";
import { updateOrganizationProfile } from "../../services/api/authApi";
import "../../styles/layout.css";

const MAX_LOGO_SIZE = 2 * 1024 * 1024;

export default function SettingsPage() {
  const { language } = useLanguage();
  const isEnglish = language === "en";
  const dir = isEnglish ? "ltr" : "rtl";

  const { 
    user,
    updateUser,
    organizationLogoVersion,
    organizationLogoPreview,
    setOrganizationLogoPreview,
  } = useAuth();

  const currentOrganizationName =
    user?.organization?.name ?? user?.organizationName ?? "";

  const currentLogo =
    user?.organization?.logo ?? user?.organizationLogo ?? null;

  const [organizationName, setOrganizationName] = useState(
    currentOrganizationName,
  );
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const currentLogoUrl = useMemo(() => {
    const url = getApiAssetUrl(currentLogo);

    if (!url) return undefined;

    return `${url}${url.includes("?") ? "&" : "?"}v=${organizationLogoVersion}`;
  }, [currentLogo, organizationLogoVersion]);

  const displayedLogo =
    logoPreview ?? organizationLogoPreview ?? currentLogoUrl;

  useEffect(() => {
    setOrganizationName(currentOrganizationName);
  }, [currentOrganizationName]);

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
          : "من فضلك اختاري ملف صورة صالح.",
      );

      event.target.value = "";
      return;
    }

    if (file.size > MAX_LOGO_SIZE) {
      toast.error(
        isEnglish
          ? "Logo size must not exceed 2 MB."
          : "حجم الشعار يجب ألا يتجاوز 2 ميجابايت.",
      );

      event.target.value = "";
      return;
    }

    setLogoFile(file);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!user) return;

    const trimmedName = organizationName.trim();

    if (!trimmedName) {
      toast.error(
        isEnglish
          ? "Organization name is required."
          : "اسم المؤسسة مطلوب.",
      );
      return;
    }

    if (trimmedName.length > 150) {
      toast.error(
        isEnglish
          ? "Organization name must not exceed 150 characters."
          : "اسم المؤسسة يجب ألا يتجاوز 150 حرفًا.",
      );
      return;
    }

    const nameChanged = trimmedName !== currentOrganizationName;

    if (!nameChanged && !logoFile) {
      toast.info(
        isEnglish
          ? "There are no changes to save."
          : "لا توجد تغييرات لحفظها.",
      );
      return;
    }

    setSaving(true);

    try {
      const updated = await updateOrganizationProfile(
        {
          ...(nameChanged ? { name: trimmedName } : {}),
          ...(logoFile ? { logo: logoFile } : {}),
        },
        user,
      );

      const nextOrganization = {
        id: updated.id ?? user.organization?.id ?? user.organizationId ?? 0,
        code: updated.code ?? user.organization?.code ?? null,
        name: updated.name ?? trimmedName,
        logo: updated.logoUrl ?? updated.logo ?? currentLogo,
      };

      if (logoFile) {
        setOrganizationLogoPreview(logoFile);
      }

      updateUser({
        organization: nextOrganization,
        organizationId: nextOrganization.id || user.organizationId,
        organizationName: nextOrganization.name,
        organizationLogo: nextOrganization.logo,
      });

      setOrganizationName(nextOrganization.name ?? trimmedName);
      setLogoFile(null);

      toast.success(
        isEnglish
          ? "Organization details updated successfully."
          : "تم تحديث بيانات المؤسسة بنجاح.",
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : isEnglish
            ? "Unable to update organization details."
            : "تعذر تحديث بيانات المؤسسة.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="settings-page add-member-page"
      dir={dir}
      style={{ textAlign: isEnglish ? "left" : "right" }}
    >
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {isEnglish ? "System Tools" : "أدوات النظام"}
          </div>

          <h1>{isEnglish ? "Settings" : "الإعدادات"}</h1>

          <p>
            {isEnglish
              ? "Manage your organization details and the logo displayed throughout the system."
              : "تعديل بيانات المؤسسة والشعار الظاهرين في جميع أجزاء النظام."}
          </p>
        </div>
      </div>

      <section className="add-member-card settings-card">
        <div className="add-member-card-header">
          <div className="add-member-icon">
            <Building2 size={23} />
          </div>

          <div>
            <h2>
              {isEnglish ? "Organization Information" : "بيانات المؤسسة"}
            </h2>

            <p>
              {isEnglish
                ? "Update your organization name and logo used throughout the system."
                : "حدّث اسم المؤسسة والشعار المستخدمين داخل النظام."}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="add-member-form-body settings-form-content">
            <section className="settings-field settings-name-field">
              <label htmlFor="organization-name">
                <span className="field-label">
                  {isEnglish ? "Organization Name" : "اسم المؤسسة"}
                </span>
              </label>

              <input
                id="organization-name"
                type="text"
                value={organizationName}
                onChange={(event) =>
                  setOrganizationName(event.target.value)
                }
                maxLength={150}
                placeholder={
                  isEnglish
                    ? "Enter organization name"
                    : "اكتبي اسم المؤسسة"
                }
                disabled={saving}
                dir={dir}
                style={{ textAlign: isEnglish ? "left" : "right" }}
              />

              <div
                className="settings-input-meta"
                dir={dir}
              >
                <small>
                  {isEnglish
                    ? "Maximum 150 characters."
                    : "بحد أقصى 150 حرفًا."}
                </small>

                <small>{organizationName.length}/150</small>
              </div>
            </section>

            <section className="settings-field settings-logo-field">
              <div className="settings-logo-title">
                <div>
                  <label htmlFor="organization-logo">
                    <span className="field-label">
                      {isEnglish ? "Organization Logo" : "شعار المؤسسة"}
                    </span>
                  </label>

                  <p style={{fontSize:13}}className="settings-field-description">
                    {isEnglish
                      ? "Choose a clear image to represent your organization in the application."
                      : "اختاري صورة واضحة لتمثيل المؤسسة داخل التطبيق."}
                  </p>
                </div>
              </div>

              <div className="settings-logo-panel">
                <div className="settings-logo-preview">
                  {displayedLogo ? (
                    <img 
                      src={displayedLogo}
                      alt={
                        isEnglish
                          ? "Organization Logo"
                          : "شعار المؤسسة"
                      }
                    />
                  ) : (
                    <ImagePlus size={30} />
                  )}
                </div>

                <div className="settings-logo-actions">
                  <strong>
                    {logoFile
                      ? isEnglish
                        ? "New logo selected"
                        : "تم اختيار شعار جديد"
                      : isEnglish
                        ? "Current Logo"
                        : "الشعار الحالي"}
                  </strong>

                  <span className="settings-logo-hint">
                    {logoFile
                      ? logoFile.name
                      : isEnglish
                        ? "You can upload a PNG or JPG image."
                        : "يمكنك رفع صورة بصيغة PNG أو JPG"}
                  </span>

                  <div className="settings-logo-buttons">
                    <label
                      className="settings-upload-button"
                      htmlFor="organization-logo"
                    >
                      <Upload size={16} />

                      <span>
                        {logoFile
                          ? isEnglish
                            ? "Choose Another Image"
                            : "اختيار صورة أخرى"
                          : isEnglish
                            ? "Upload New Logo"
                            : "رفع شعار جديد"}
                      </span>
                    </label>

                    {logoFile && (
                      <button
                        className="settings-remove-logo"
                        type="button"
                        onClick={() => setLogoFile(null)}
                        disabled={saving}
                      >
                        <X size={14} />
                        {isEnglish ? "Cancel" : "إلغاء"}
                      </button>
                    )}
                  </div>

                  <small>
                    {isEnglish
                      ? "Maximum image size: 2 MB."
                      : "الحد الأقصى لحجم الصورة 2 ميجابايت."}
                  </small>
                </div>

                <input
                  id="organization-logo"
                  className="settings-file-input"
                  type="file"
                  accept="image/*"
                  onChange={handleLogoChange}
                  disabled={saving}
                />
              </div>
            </section>
          </div>

          <div className="add-member-actions settings-actions">
            <div
              style={{
                display: "flex",
                justifyContent: "flex-start",
                width: "100%",
              }}
            >
              <button
                type="submit"
                className="button button-primary settings-save-button"
                disabled={saving}
              >
                {saving ? (
                  <Save size={17} />
                ) : (
                  <CheckCircle2 size={17} />
                )}

                {saving
                  ? isEnglish
                    ? "Saving..."
                    : "جارٍ الحفظ..."
                  : isEnglish
                    ? "Save Changes"
                    : "حفظ التغييرات"}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
