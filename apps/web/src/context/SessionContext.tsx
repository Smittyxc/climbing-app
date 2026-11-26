import { createContext, useContext, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import LoadingPage from "../pages/LoadingPage";

export interface AppUser {
  id: string;
  email: string | null;
  user_metadata: { first_name?: string };
}

export interface AppSession {
  user: AppUser;
}

const SessionContext = createContext<{
  session: AppSession | null;
  signOutUser: () => Promise<void>;
}>({
  session: null,
  signOutUser: async () => { },
});

// eslint-disable-next-line react-refresh/only-export-components
export const useSession = () => {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return context;
};

type Props = { children: React.ReactNode };

export const SessionProvider = ({ children }: Props) => {
  const [session, setSession] = useState<AppSession | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setSession(
        user
          ? {
            user: {
              id: user.uid,
              email: user.email,
              user_metadata: { first_name: user.displayName ?? undefined },
            },
          }
          : null
      );
      setIsAuthLoading(false);
    });

    return unsubscribe;
  }, []);

  const signOutUser = async () => {
    await signOut(auth);
  };

  return (
    <SessionContext.Provider value={{ session, signOutUser }}>
      {isAuthLoading ? <LoadingPage /> : children}
    </SessionContext.Provider>
  );
};
