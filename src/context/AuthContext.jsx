import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminRecord, setAdminRecord] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  /**
   * Verifies administrator authorization directly against the PostgreSQL
   * admin_users table (never trusts frontend-only flags or user metadata).
   */
  const verifyAdminRole = useCallback(async (currentUser) => {
    if (!supabase || !currentUser?.id) {
      setIsAdmin(false);
      setAdminRecord(null);
      return false;
    }

    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('id, role, created_at')
        .eq('id', currentUser.id)
        .eq('role', 'admin')
        .maybeSingle();

      if (error || !data) {
        setIsAdmin(false);
        setAdminRecord(null);
        return false;
      }

      setIsAdmin(true);
      setAdminRecord(data);
      return true;
    } catch {
      setIsAdmin(false);
      setAdminRecord(null);
      return false;
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return undefined;
    }

    let isMounted = true;

    async function bootstrapSession() {
      try {
        const { data } = await supabase.auth.getSession();
        const activeSession = data?.session || null;
        if (!isMounted) return;
        setSession(activeSession);
        setUser(activeSession?.user || null);
        if (activeSession?.user) {
          await verifyAdminRole(activeSession.user);
        } else {
          setIsAdmin(false);
          setAdminRecord(null);
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    bootstrapSession();

    const { data: subscriptionData } = supabase.auth.onAuthStateChange(
      async (_event, nextSession) => {
        if (!isMounted) return;
        setSession(nextSession);
        setUser(nextSession?.user || null);
        if (nextSession?.user) {
          await verifyAdminRole(nextSession.user);
        } else {
          setIsAdmin(false);
          setAdminRecord(null);
        }
        setLoading(false);
      }
    );

    return () => {
      isMounted = false;
      subscriptionData?.subscription?.unsubscribe();
    };
  }, [verifyAdminRole]);

  const signInAdmin = useCallback(
    async (email, password) => {
      if (!supabase) {
        throw new Error('Supabase is not configured. Check your .env file.');
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        throw new Error('Invalid email or password. Please verify your credentials.');
      }

      const authorized = await verifyAdminRole(data.user);
      if (!authorized) {
        await supabase.auth.signOut();
        throw new Error(
          'Access denied. This account is not authorized as a library administrator.'
        );
      }

      return data;
    },
    [verifyAdminRole]
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setIsAdmin(false);
    setAdminRecord(null);
  }, []);

  const requestPasswordReset = useCallback(async (email) => {
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    const redirectTo = `${window.location.origin}/admin/reset-password`;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo,
    });
    if (error) {
      throw new Error(error.message || 'Could not send password reset email.');
    }
  }, []);

  const updatePassword = useCallback(async (newPassword) => {
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      throw new Error(error.message || 'Could not update password.');
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        isAdmin,
        adminRecord,
        loading,
        signInAdmin,
        signOut,
        requestPasswordReset,
        updatePassword,
        verifyAdminRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}
