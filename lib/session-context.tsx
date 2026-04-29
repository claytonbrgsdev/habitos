"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { SessionPayload } from "./auth";

interface SessionContextValue {
  user: SessionPayload | null;
  loading: boolean;
}

const SessionContext = createContext<SessionContextValue>({ user: null, loading: true });

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => setUser(d.user ?? null))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  return <SessionContext.Provider value={{ user, loading }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  return useContext(SessionContext);
}
