import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  ApiError,
  clearStoredToken,
  getStoredToken,
} from "../services/api/api";

import {
  getCurrentUser,
  loginRequest,
  type AuthUser,
} from "../services/api/authApi";

type AuthContextValue = {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (
    username: string,
    password: string,
    remember: boolean,
  ) => Promise<void>;
  logout: () => void;
  updateUser: (updates: Partial<AuthUser>) => void;
  organizationLogoVersion: number;
  organizationLogoPreview: string | null;
  setOrganizationLogoPreview: (file: File | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);
const AUTH_USER_STORAGE_KEY = "authUser";

function getAuthStorage(): Storage | null {
  if (sessionStorage.getItem("accessToken")) return sessionStorage;
  if (localStorage.getItem("accessToken")) return localStorage;
  return null;
}

function readCachedUser(): AuthUser | null {
  const storage = getAuthStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(AUTH_USER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    storage.removeItem(AUTH_USER_STORAGE_KEY);
    return null;
  }
}

function saveCachedUser(user: AuthUser): void {
  getAuthStorage()?.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(user));
}

function clearCachedUser(): void {
  localStorage.removeItem(AUTH_USER_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_USER_STORAGE_KEY);
}

/**
 * /auth/login currently returns organization { id, name, logo }, while
 * /auth/me may return organizationId + organizationName without the logo.
 * Merge both shapes so a refresh does not erase the branding returned at login.
 */
function mergeAuthUser(
  fresh: AuthUser,
  fallback?: AuthUser | null,
): AuthUser {
  const freshOrganization = fresh.organization ?? null;
  const fallbackOrganization = fallback?.organization ?? null;

  const organizationId =
    fresh.organizationId ??
    freshOrganization?.id ??
    fallback?.organizationId ??
    fallbackOrganization?.id;

  const organizationName =
    freshOrganization?.name ??
    fresh.organizationName ??
    fallbackOrganization?.name ??
    fallback?.organizationName;

  const organizationLogo =
    freshOrganization?.logo ??
    fresh.organizationLogo ??
    fallbackOrganization?.logo ??
    fallback?.organizationLogo;

  const organizationCode =
    freshOrganization?.code ?? fallbackOrganization?.code;

  const hasOrganization =
    organizationId != null ||
    Boolean(organizationName) ||
    Boolean(organizationLogo);

  return {
    ...fallback,
    ...fresh,
    isDev:
      typeof fresh.isDev === "boolean"
        ? fresh.isDev
        : fallback?.isDev === true,
    organization: hasOrganization
      ? {
          id: organizationId ?? 0,
          name: organizationName ?? null,
          logo: organizationLogo ?? null,
          code: organizationCode ?? null,
        }
      : null,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [organizationLogoVersion, setOrganizationLogoVersion] = useState(() => Date.now());
  const [organizationLogoPreview, setOrganizationLogoPreviewState] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const token = getStoredToken();

    if (!token) {
      clearCachedUser();
      setIsLoading(false);
      return () => {
        active = false;
      };
    }

    // Show the last known profile immediately while /auth/me is loading.
    const cachedUser = readCachedUser();
    if (cachedUser && active) setUser(cachedUser);

    getCurrentUser()
      .then((currentUser) => {
        if (!active) return;

        const mergedUser = mergeAuthUser(currentUser, cachedUser);
        setUser(mergedUser);
        saveCachedUser(mergedUser);
      })
      .catch((error: unknown) => {
        if (!active) return;

        if (error instanceof ApiError && error.status === 401) {
          clearStoredToken();
          clearCachedUser();
          setUser(null);
          return;
        }

        // Keep the cached profile and token if the API is temporarily unavailable.
        setUser(cachedUser);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (username: string, password: string, remember: boolean) => {
      const response = await loginRequest(username, password);

      if (!response.accessToken) {
        throw new Error("لم يرجع الخادم accessToken في استجابة تسجيل الدخول.");
      }

      clearStoredToken();
      clearCachedUser();

      const storage = remember ? localStorage : sessionStorage;
      storage.setItem("accessToken", response.accessToken);

      try {
        const currentUser = await getCurrentUser();
        const mergedUser = mergeAuthUser(currentUser, response.user);

        setUser(mergedUser);
        saveCachedUser(mergedUser);
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          clearStoredToken();
          clearCachedUser();
        }

        // Login response already contains the organization name and logo.
        // Keep it if /auth/me is unavailable or returns an incomplete profile.
        const loginUser = response.user;
        if (loginUser) {
          setUser(loginUser);
          saveCachedUser(loginUser);
        } else {
          setUser(null);
        }

        if (error instanceof ApiError && error.status === 401) throw error;
        // Do not fail a successful login just because the profile refresh failed.
      }
    },
    [],
  );

  const updateUser = useCallback((updates: Partial<AuthUser>) => {
    if (updates.organization?.logo !== undefined || updates.organizationLogo !== undefined) {
      setOrganizationLogoVersion((version) => version + 1);
    }

    setUser((current) => {
      if (!current) return current;
      const nextUser: AuthUser = {
        ...current,
        ...updates,
        organization: updates.organization
          ? { ...current.organization, ...updates.organization }
          : current.organization,
      };
      saveCachedUser(nextUser);
      return nextUser;
    });
  }, []);

  const setOrganizationLogoPreview = useCallback((file: File | null) => {
    setOrganizationLogoPreviewState((current) => {
      if (current) URL.revokeObjectURL(current);
      return file ? URL.createObjectURL(file) : null;
    });
    if (file) setOrganizationLogoVersion((version) => version + 1);
  }, []);

  const logout = useCallback(() => {
    setOrganizationLogoPreviewState((current) => {
      if (current) URL.revokeObjectURL(current);
      return null;
    });
    clearStoredToken();
    clearCachedUser();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      logout,
      updateUser,
      organizationLogoVersion,
      organizationLogoPreview,
      setOrganizationLogoPreview,
    }),
    [user, isLoading, login, logout, updateUser, organizationLogoVersion, organizationLogoPreview, setOrganizationLogoPreview],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
