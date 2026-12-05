import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { STORE_INFO, VALIDATION_LIMITS } from '@/src/config/store';
import { auth, db, googleProvider } from '@/src/lib/firebase';
import { handleFirestoreError, OperationType } from '@/src/lib/firestoreError';
import type { UserProfile, UserRole } from '@/src/types/domain';

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  role: UserRole;
  isStaff: boolean;
  isAdmin: boolean;
  loading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  updateProfileInfo: (data: { displayName: string; phone: string; city: string }) => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [role, setRole] = useState<UserRole>('cliente');
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setRole('cliente');
        setLoading(false);
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);

        const isBootstrap =
          user.email?.toLowerCase() === STORE_INFO.bootstrapAdminEmail.toLowerCase() &&
          user.emailVerified;

        let resolvedRole: UserRole = isBootstrap ? 'administrador' : 'cliente';

        // Check explicit role assignment doc
        try {
          const roleSnap = await getDoc(doc(db, 'roles', user.uid));
          if (roleSnap.exists()) {
            const roleData = roleSnap.data() as { role?: UserRole };
            if (roleData.role) {
              resolvedRole = isBootstrap ? 'administrador' : roleData.role;
            }
          }
        } catch {
          // If roles doc doesn't exist yet, fall back cleanly
        }

        setRole(resolvedRole);

        if (!userSnap.exists()) {
          const newProfile = {
            uid: user.uid,
            displayName: (user.displayName || user.email?.split('@')[0] || 'Baterista').slice(
              0,
              VALIDATION_LIMITS.displayNameMaxLength,
            ),
            email: (user.email || '').slice(0, VALIDATION_LIMITS.emailMaxLength),
            phone: '',
            city: '',
            role: 'cliente' as const,
            active: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
          setProfile({
            ...newProfile,
            role: resolvedRole,
          });
        } else {
          const data = userSnap.data() as UserProfile;
          setProfile({
            ...data,
            role: isBootstrap ? 'administrador' : data.role || resolvedRole,
          });
          if (!isBootstrap && data.role) {
            setRole(data.role);
          }
        }
      } catch (error) {
        console.error('Erro ao carregar perfil:', error);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Falha ao entrar com Google.';
      if (msg.includes('popup-closed-by-user')) {
        setAuthError('Login cancelado. Tente novamente quando quiser acessar sua conta.');
      } else {
        setAuthError('Não foi possível concluir o login com Google neste momento.');
      }
    }
  };

  const logout = async () => {
    await signOut(auth);
    setProfile(null);
    setRole('cliente');
  };

  const updateProfileInfo = async (data: {
    displayName: string;
    phone: string;
    city: string;
  }) => {
    if (!firebaseUser) return;
    const clean = {
      displayName: data.displayName.trim().slice(0, VALIDATION_LIMITS.displayNameMaxLength),
      phone: data.phone.trim().slice(0, VALIDATION_LIMITS.phoneMaxLength),
      city: data.city.trim().slice(0, VALIDATION_LIMITS.cityMaxLength),
      updatedAt: serverTimestamp(),
    };
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), clean);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              displayName: clean.displayName,
              phone: clean.phone,
              city: clean.city,
            }
          : prev,
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        role,
        isStaff: role === 'funcionario' || role === 'administrador',
        isAdmin: role === 'administrador',
        loading,
        authError,
        signInWithGoogle,
        logout,
        updateProfileInfo,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
