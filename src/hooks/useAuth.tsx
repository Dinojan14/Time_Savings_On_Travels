import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { TimekeeperVerification, User } from '../types';
import { ApiError, fetchJson } from '../utils/http';

const TOKEN_KEY = 'tst_auth_token';

export function getAuthToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function setAuthToken(token: string) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

type TimekeeperApplication = {
  name: string;
  email: string;
  password: string;
  phone: string;
  districtId: string;
  stationName: string;
  operatorType: 'private' | 'sltb' | 'both';
  licenseRef: string;
};

type AuthContextValue = {
  user: User | null;
  allUsers: User[];
  refreshUsers: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  registerTimekeeper: (input: TimekeeperApplication) => Promise<{ pending: boolean; user: User }>;
  updateTimekeeperStatus: (userId: string, status: TimekeeperVerification) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function apiJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  return fetchJson<T>(url, { ...options, token: getAuthToken() });
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);

  const refreshUsers = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setAllUsers([]);
      return;
    }
    try {
      const list = await apiJson<User[]>('/api/users');
      setAllUsers(list);
    } catch {
      // ignore if non-admin
    }
  }, []);

  // Restore session from SQLite backend on page reload
  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;
    apiJson<{ user: User }>('/api/auth/me')
      .then((res) => {
        setUser(res.user);
        if (res.user.role === 'admin') {
          void refreshUsers();
        }
      })
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          setAuthToken('');
          setUser(null);
        }
      });
  }, [refreshUsers]);

  const login = async (email: string, password: string): Promise<User> => {
    const res = await apiJson<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(res.token);
    setUser(res.user);
    if (res.user.role === 'admin') {
      await refreshUsers();
    } else {
      setAllUsers([]);
    }
    return res.user;
  };

  const register = async (
    name: string,
    email: string,
    password: string
  ): Promise<User> => {
    const res = await apiJson<{ token: string; user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  };

  const registerTimekeeper = async (
    input: TimekeeperApplication
  ): Promise<{ pending: boolean; user: User }> => {
    const res = await apiJson<{ pending?: boolean; user: User }>(
      '/api/auth/register-timekeeper',
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    // Strict approval gate: DO NOT log pending timekeepers in until Master Admin approves!
    return { pending: true, user: res.user };
  };

  const updateTimekeeperStatus = async (
    userId: string,
    status: TimekeeperVerification
  ) => {
    const updated = await apiJson<User>(`/api/users/${encodeURIComponent(userId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setAllUsers((prev) => prev.map((u) => (u.id === userId ? updated : u)));
    setUser((curr) => (curr && curr.id === userId ? updated : curr));
  };

  const logout = async () => {
    const token = getAuthToken();
    if (token) {
      await apiJson('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    }
    setAuthToken('');
    setUser(null);
    setAllUsers([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        allUsers,
        refreshUsers,
        login,
        register,
        registerTimekeeper,
        updateTimekeeperStatus,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
