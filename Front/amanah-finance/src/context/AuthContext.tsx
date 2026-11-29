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
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const token = getStoredToken();

    if (!token) {
      setIsLoading(false);

      return () => {
        active = false;
      };
    }

    getCurrentUser()
      .then((currentUser) => {
        if (active) {
          // Authorization flags must come from the authenticated profile,
          // never from a locally stored value.
          setUser({
            ...currentUser,
            isDev: currentUser.isDev === true,
          });
        }
      })
      .catch((error: unknown) => {
        if (!active) return;

        // Clear token only when it is actually invalid.
        if (error instanceof ApiError && error.status === 401) {
          clearStoredToken();
          setUser(null);
          return;
        }

        // Keep the token if the server is temporarily unavailable.
        setUser(null);
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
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
      const storage = remember ? localStorage : sessionStorage;

      storage.setItem("accessToken", response.accessToken);

      try {
        const currentUser = await getCurrentUser();

        setUser({
          ...currentUser,
          // The login response explicitly includes isDev; preserve it if /auth/me omits it.
          isDev:
            typeof currentUser.isDev === "boolean"
              ? currentUser.isDev
              : response.user.isDev,
        });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          clearStoredToken();
        }

        setUser(null);

        throw error;
      }
    },
    [],
  );

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      logout,
    }),
    [user, isLoading, login, logout],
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
