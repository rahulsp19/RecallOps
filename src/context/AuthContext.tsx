import { createContext, useContext, useState, type ReactNode } from 'react';

export interface DemoGithubUser {
  login: string;
  name: string;
  email: string;
  avatarUrl: string;
  org: string;
  signedInAt: string;
}

interface AuthContextValue {
  user: DemoGithubUser | null;
  signInWithGithub: (handle?: string) => void;
  signOut: () => void;
}

const STORAGE_KEY = 'recallops_demo_github_user';

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): DemoGithubUser | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DemoGithubUser;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DemoGithubUser | null>(readStoredUser);

  const signInWithGithub = (handle = 'rahulsp19') => {
    const cleanHandle = handle.trim().replace(/^@/, '') || 'rahulsp19';
    const nextUser: DemoGithubUser = {
      login: cleanHandle,
      name: cleanHandle === 'rahulsp19' ? 'Rahul SP' : cleanHandle,
      email: `${cleanHandle}@users.noreply.github.com`,
      avatarUrl: `https://github.com/${encodeURIComponent(cleanHandle)}.png?size=80`,
      org: cleanHandle,
      signedInAt: new Date().toISOString(),
    };
    setUser(nextUser);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
    } catch {
      // Ignore storage failures
    }
  };

  const signOut = () => {
    setUser(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }
  };

  return (
    <AuthContext.Provider value={{ user, signInWithGithub, signOut }}>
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
