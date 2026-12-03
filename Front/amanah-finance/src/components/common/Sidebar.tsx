import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  History,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  Users,
  WalletCards,
  BookOpen,
  X,
  UserPlus,
  TrendingUp,
  TrendingDown,
  Building2,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";

type SidebarProps = {
  mobileNav: boolean;
  onClose: () => void;
};

function resolveOrganizationLogo(path?: string | null): string | null {
  if (!path?.trim()) return null;

  const value = path.trim();
  if (/^https?:\/\//i.test(value)) return value;

  const apiBase = import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, "");
  const apiOrigin = apiBase?.replace(/\/api\/?$/i, "") ?? "";

  return value.startsWith("/")
    ? `${apiOrigin}${value}`
    : `${apiOrigin}/${value}`;
}

export default function Sidebar({ mobileNav, onClose }: SidebarProps) {
  const { logout, user, organizationLogoVersion, organizationLogoPreview } = useAuth();
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [logoFailed, setLogoFailed] = useState(false);

  const companyName =
    user?.organization?.name?.trim() ||
    user?.organizationName?.trim() ||
    (user?.isDev ? "إدارة المنصة" : "المؤسسة");
  const companyCode = user?.organization?.code?.trim();
  const logoPath =
    user?.organization?.logo || user?.organizationLogo || null;
  const resolvedLogoUrl = resolveOrganizationLogo(logoPath);
  const logoUrl = organizationLogoPreview ?? (resolvedLogoUrl
    ? `${resolvedLogoUrl}${resolvedLogoUrl.includes("?") ? "&" : "?"}v=${organizationLogoVersion}`
    : null);

  useEffect(() => {
    setLogoFailed(false);
  }, [logoUrl]);

  const nav = [
    { to: "/dashboard", label: t("لوحة التحكم"), icon: LayoutDashboard },
    { to: "/members", label: t("إدارة الأعضاء"), icon: Users },
    { to: "/payments", label: t("المدفوعات"), icon: WalletCards },
    { to: "/accounts", label: t("دليل الحسابات"), icon: BookOpen },
    { to: "/revenues", label: t("الإيرادات"), icon: TrendingUp },
    { to: "/expenses", label: t("المصروفات"), icon: TrendingDown },
    { to: "/add-member", label: t("إضافة عضو جديد"), icon: UserPlus },
  ];

  return (
    <>
      {mobileNav && (
        <button
          className="mobile-overlay"
          onClick={onClose}
          aria-label={t("إغلاق القائمة")}
        />
      )}

      <aside dir={language === "ar" ? "rtl" : "ltr"} className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand">
  <div className="brand-mark">
    {logoUrl && !logoFailed ? (
      <img
        key={logoUrl}
        src={logoUrl}
        alt={`${t("شعار")} ${companyName}`}
        onError={() => setLogoFailed(true)}
      />
    ) : (
      <ShieldCheck size={23} />
    )}
  </div>

  <div className="brand-copy">
    {/* إضافة margin: 0 هنا تلغي المسافة التلقائية للفقرة */}
    <p style={{ fontWeight: "bold", margin: 0 }}>{companyName}</p>
    {/* {companyCode && <span>{companyCode}</span>} */}
  </div>

  <button className="icon-button sidebar-close" onClick={onClose}>
    <X size={18} />
  </button>
</div>


        <div className="workspace-label">{t("القائمة الرئيسية")}</div>

        <nav className="nav-list">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {user?.isDev === true && (
          <section className="developer-nav-section" aria-label="Is Developer">
            <div className="workspace-label">Is Developer</div>
            <nav className="nav-list">
              <NavLink
                to="/admin/organizations"
                onClick={onClose}
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`
                }
              >
                <Building2 size={17} />
                <span>{t("إدارة المؤسسات")}</span>
              </NavLink>

              <NavLink
                to="/audit-logs"
                onClick={onClose}
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`
                }
              >
                <History size={17} />
                <span>{t("سجل العمليات")}</span>
              </NavLink>
            </nav>
          </section>
        )}

        <div className="sidebar-bottom">
          <div className="workspace-label tools-label">{t("أدوات النظام")}</div>

          <NavLink
            to="/settings"
            onClick={onClose}
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            <Settings size={17} />
            <span>{t("الإعدادات")}</span>
          </NavLink>
          <button
            className="nav-item logout"
            onClick={() => {
              logout();
              onClose();
              navigate("/login", { replace: true });
            }}
          >
            <LogOut size={17} />
            <span>{t("تسجيل الخروج")}</span>
          </button>
          {/* <div className="sidebar-footer">© 2026 {companyName}</div> */}
          <div className="sidebar-footer"> DotNet Solutions © 2026</div>
        </div>
      </aside>
    </>
  );
}
