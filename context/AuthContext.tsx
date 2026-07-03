import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
  useMemo,
  useCallback,
} from "react";
import { tokenStorage, StoredUser } from "../services/tokenStorage";

interface AuthContextValue {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: StoredUser | null;
  signIn: (token: string, user: StoredUser) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<StoredUser | null>(null);

  // Single source of truth for initialization
  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      try {
        const token = await tokenStorage.getToken();
        const storedUser = await tokenStorage.getUser();

        if (isMounted) {
          if (token && storedUser) {
            setUser(storedUser);
            setIsAuthenticated(true);
          } else {
            await tokenStorage.clearToken();
            await tokenStorage.clearUser();
          }
        }
      } catch (e) {
        console.error("Auth check failed", e);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    initAuth();

    // Cleanup to prevent memory leaks/state updates on unmounted components
    return () => {
      isMounted = false;
    };
  }, []);

  const signIn = useCallback(async (token: string, newUser: StoredUser) => {
    await tokenStorage.saveToken(token);
    await tokenStorage.saveUser(newUser);
    setUser(newUser);
    setIsAuthenticated(true);
  }, []);

  const signOut = useCallback(async () => {
    await tokenStorage.clearToken();
    await tokenStorage.clearUser();
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  // Memoize the value to prevent unnecessary re-renders of children
  const value = useMemo(
    () => ({
      isAuthenticated,
      isLoading,
      user,
      signIn,
      signOut,
    }),
    [isAuthenticated, isLoading, user, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}
