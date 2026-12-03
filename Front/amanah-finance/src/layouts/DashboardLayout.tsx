import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  Menu,
  Moon,
  Sun,
  Settings,
  LogOut,
  UserRound,
  Languages,
} from "lucide-react";
import { Toaster, toast } from "sonner";

import NewPaymentModal from "../components/payments/NewPaymentModal";
import Sidebar from "../components/common/Sidebar";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getMembers, type MemberRecord } from "../services/api/membersApi";

type Theme = "light" | "dark";

export default function DashboardLayout() {
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [membersLoading, setMembersLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [paymentModal, setPaymentModal] = useState(false);
  const [paymentMemberId, setPaymentMemberId] = useState<number | undefined>();
  const [mobileNav, setMobileNav] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(() => {
    if (typeof window === "undefined") return "light";

    return localStorage.getItem("amanah-theme") === "dark" ? "dark" : "light";
  });

  const profileMenuRef = useRef<HTMLDivElement>(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { language, toggleLanguage, t } = useLanguage();

  // const title = t(
  //   ({
  //     "/dashboard": "لوحة التحكم",
  //     "/members": "إدارة الأعضاء",
  //     "/payments": "المدفوعات",
  //     "/accounts": "دليل الحسابات",
  //     "/revenues": "الإيرادات",
  //     "/expenses": "المصروفات",
  //     "/add-member": "إضافة عضو جديد",
  //     "/audit-logs": "سجل العمليات",
  //     "/admin/organizations": "إدارة المؤسسات",
  //     "/settings": "الإعدادات",
      
  //   } as Record<string, string>)[location.pathname] ??
  //     (location.pathname.startsWith("/admin/") ? "إدارة المؤسسات" : "أمانة"),
  // );
  const pageTitles: Record<string, string> = {
  "/dashboard": "لوحة التحكم",
  "/members": "إدارة الأعضاء",
  "/payments": "المدفوعات",
  "/accounts": "دليل الحسابات",
  "/revenues": "الإيرادات",
  "/expenses": "المصروفات",
  "/add-member": "إضافة عضو جديد",
  "/audit-logs": "سجل العمليات",
  "/admin/organizations": "إدارة المؤسسات",
  "/settings": "الإعدادات",
};

const pageTitle = location.pathname.startsWith("/members/")
  ? "تفاصيل العضو"
  : pageTitles[location.pathname] ??
    (location.pathname.startsWith("/admin/")
      ? "إدارة المؤسسات"
      : "أمانة");

const title = t(pageTitle);

  useEffect(() => {
    localStorage.setItem("amanah-theme", theme);
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProfileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);


  useEffect(() => {
    setProfileMenuOpen(false);
  }, [location.pathname]);


  const loadMembers = useCallback(async (showLoader = true) => {
    if (showLoader) setMembersLoading(true);

    try {
      const result = await getMembers();
      setMembers(result);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "تعذر تحميل بيانات الأعضاء",
      );
    } finally {
      setMembersLoading(false);
    }
  }, []);

  // Load members only on member pages, not on every page in the dashboard.
  // useEffect(() => {
  //   const isMembersPage =
  //     location.pathname === "/members" ||
  //     location.pathname.startsWith("/members/");

  //   if (isMembersPage) {
  //     void loadMembers();
  //   }
  // }, [location.pathname, loadMembers]);

  // The payment modal needs the members list, so load it when the modal is opened.
  const openPayment = async (memberId?: number) => {
    setPaymentMemberId(memberId);

    if (members.length === 0) {
      await loadMembers();
    }

    setPaymentModal(true);
  };

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();

    return members.filter(
      (member) =>
        !query ||
        [member.FullName, member.Phone ?? "", String(member.Id)].some((value) =>
          value.toLocaleLowerCase().includes(query),
        ),
    );
  }, [members, search]);

  const handlePaymentSuccess = async () => {
    await loadMembers(false);
  };

  const toggleTheme = () => {
    setTheme((current) => (current === "light" ? "dark" : "light"));
  };

  const handleLogout = () => {
    setProfileMenuOpen(false);
    logout();
  };

  const handleOpenSettings = () => {
    setProfileMenuOpen(false);
    navigate("/settings");
  };

  return (
    <div className="app-shell" dir={language === "ar" ? "rtl" : "ltr"} data-theme={theme}>
      <Sidebar mobileNav={mobileNav} onClose={() => setMobileNav(false)} />

      <main className="main-area">
        <header className="topbar" dir="ltr">
          <div
  className={`topbar-start ${
    language === "en" ? "topbar-start-en" : "topbar-start-ar"
  }`}
>
            <button
              className="icon-button menu-button"
              onClick={() => setMobileNav(true)}
              type="button"
              aria-label="فتح القائمة"
            >
              <Menu size={20} />
            </button>

    


       
            <button
              className="language-toggle-button"
              type="button"
              onClick={toggleLanguage}
              aria-label={language === "ar" ? "Switch to English" : "التبديل إلى العربية"}
              title={language === "ar" ? "English" : "العربية"}
            >
              <Languages size={17} />
              <span>{language === "ar" ? "EN" : "عربي"}</span>
            </button>

            <button
              className="icon-button theme-toggle-button"
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "light" ? "تفعيل الوضع الداكن" : "تفعيل الوضع الفاتح"
              }
              title={theme === "light" ? "الوضع الداكن" : "الوضع الفاتح"}
            >
              {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
            </button>

            <span className="top-divider" />

            <div className="profile-menu-wrapper" ref={profileMenuRef}>
              <button
                className={`profile profile-trigger ${
                  profileMenuOpen ? "profile-trigger-open" : ""
                }`}
                type="button"
                onClick={() => setProfileMenuOpen((open) => !open)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                aria-label="قائمة حساب المستخدم"
              >
                <ChevronDown
                  size={15}
                  className={`muted-icon profile-chevron ${
                    profileMenuOpen ? "profile-chevron-open" : ""
                  }`}
                />

                <div className="avatar">
  {user?.username?.charAt(0).toUpperCase() || "U"}
</div>

                <div className="profile-copy">
                  <strong>{user?.username ?? "المستخدم"}</strong>        
                </div>
              </button>

{profileMenuOpen && (
  <div
    className={`profile-dropdown ${language === "en" ? "profile-dropdown-en" : ""}`}
    dir={language === "ar" ? "rtl" : "ltr"}
    role="menu"
  >
    <div className="profile-dropdown-header">
      <div className="profile-dropdown-avatar">
        <UserRound size={21} />
      </div>

      <div className="profile-dropdown-user">
        <strong>
          {user?.username ?? (language === "en" ? "User" : "المستخدم")}
        </strong>
      </div>
    </div>

    <div className="profile-dropdown-divider" />

    <button
      className="profile-dropdown-item"
      type="button"
      role="menuitem"
      onClick={handleOpenSettings}
    >
      <Settings size={18} />
      <span>{language === "en" ? "Settings" : "الإعدادات"}</span>
    </button>

    <div className="profile-dropdown-divider" />

    <button
      className="profile-dropdown-item profile-dropdown-logout"
      type="button"
      role="menuitem"
      onClick={handleLogout}
    >
      <LogOut size={18} />
      <span>{language === "en" ? "Log Out" : "تسجيل الخروج"}</span>
    </button>
  </div>
)}
            </div>
          </div>

          <div className={`top-page-title ${language === "en" ? "top-page-title-en" : ""}`} dir={language === "ar" ? "rtl" : "ltr"}>
            {title}
          </div>
        </header>

        <div className="page-content">
          <Outlet
            context={{
              members,
              filteredMembers,
              membersLoading,
              reloadMembers: () => loadMembers(false),
              search,
              setSearch,
              openPayment,
            }}
          />

          <footer className="page-footer">
            إدارة الالتزامات المالية <span>•</span> جميع الحقوق محفوظة
            2026
          </footer>
        </div>
      </main>

      {paymentModal && (
        <NewPaymentModal
          members={members}
          initialMemberId={paymentMemberId}
          onClose={() => {
            setPaymentModal(false);
            setPaymentMemberId(undefined);
          }}
          onSuccess={handlePaymentSuccess}
        />
      )}

      <Toaster position={language === "ar" ? "top-left" : "top-right"} richColors theme={theme} />
    </div>
  );
}
