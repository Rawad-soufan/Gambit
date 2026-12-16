import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import { liftSchema } from "../lib/validation";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [session, setSession] = useState(null);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const currentSession = useRef(null);
  const busy = useRef(false);
  const ready = useRef(false);

  const logout = useCallback((message = null) => {
    currentSession.current = null;
    ready.current = false;
    busy.current = false;
    setSession(null);
    setEntries([]);
    setLoadError(null);
    setLoading(false);
    setSaving(false);
    setNotice(message);
  }, []);

  const protectedRequest = useCallback(async (active, path, options) => {
    try {
      const data = await api(path, { ...options, token: active.token });
      if (currentSession.current !== active) throw new Error("The session has changed.");
      return data;
    } catch (error) {
      if (error.status === 401 && currentSession.current === active) logout(error.message);
      throw error;
    }
  }, [logout]);

  const retryLoad = useCallback(async () => {
    const active = currentSession.current;
    if (!active || busy.current) return;
    busy.current = true;
    ready.current = false;
    setLoading(true);
    setLoadError(null);
    try {
      setEntries(await protectedRequest(active, "/lifts"));
      ready.current = true;
    } catch (error) {
      if (currentSession.current === active) setLoadError(error.message);
    } finally {
      if (currentSession.current === active) {
        busy.current = false;
        setLoading(false);
      }
    }
  }, [protectedRequest]);

  useEffect(() => {
    if (session) void retryLoad();
  }, [session, retryLoad]);

  async function login(credentials) {
    const next = await api("/auth/login", { method: "POST", body: credentials });
    currentSession.current = next;
    setLoading(true);
    setSession(next);
    setNotice("Signed in. Welcome to Gambit.");
  }

  async function register(credentials) {
    await api("/auth/register", { method: "POST", body: credentials });
    setNotice("Account created. Log in to start your lift log.");
  }

  async function mutate(path, method, body, update, message) {
    const active = currentSession.current;
    if (!active || !ready.current) throw new Error("Wait for your lift log to load.");
    if (busy.current) throw new Error("A change is already in progress.");
    busy.current = true;
    setSaving(true);
    try {
      const result = await protectedRequest(active, path, { method, body });
      setEntries((current) => update(current, result));
      setNotice(message);
      return result;
    } finally {
      if (currentSession.current === active) {
        busy.current = false;
        setSaving(false);
      }
    }
  }

  const getLift = useCallback((id) => {
    const active = currentSession.current;
    if (!active) return Promise.reject(new Error("Log in to continue."));
    return protectedRequest(active, "/lifts/" + encodeURIComponent(id));
  }, [protectedRequest]);

  async function saveLift(input, id) {
    const body = liftSchema.parse(input);
    const path = id ? "/lifts/" + encodeURIComponent(id) : "/lifts";
    return mutate(path, id ? "PUT" : "POST", body, (current, saved) => {
      const exists = current.some((entry) => entry.id === saved.id);
      return exists
        ? current.map((entry) => entry.id === saved.id ? saved : entry)
        : [saved, ...current];
    }, id ? "Lift updated." : "Lift saved.");
  }

  function deleteLift(id) {
    return mutate("/lifts/" + encodeURIComponent(id), "DELETE", undefined,
      (current) => current.filter((entry) => entry.id !== id),
      "Lift deleted. Your summaries have been updated.");
  }

  return (
    <AppContext.Provider value={{
      signedIn: !!session, user: session?.user ?? null, token: session?.token ?? null,
      login, register, logout, entries, loading, saving, loadError, retryLoad,
      getLift, saveLift, deleteLift, notice, dismissNotice: () => setNotice(null),
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const app = useContext(AppContext);
  if (!app) throw new Error("useApp must be inside AppProvider.");
  return app;
}
