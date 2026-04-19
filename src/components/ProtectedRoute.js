import { useEffect, useState } from "react";
import { auth, db } from "../services/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { Navigate, useLocation } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";

function ProtectedRoute({ children, requireAdmin = false }) {
  const [authState, setAuthState] = useState({
    isLoading: true,
    user: null,
    isAdmin: false,
  });
  const location = useLocation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setAuthState({
          isLoading: false,
          user: null,
          isAdmin: false,
        });
        return;
      }

      if (!requireAdmin) {
        setAuthState({
          isLoading: false,
          user: currentUser,
          isAdmin: false,
        });
        return;
      }

      try {
        const userSnapshot = await getDoc(doc(db, "users", currentUser.uid));
        const isAdmin = userSnapshot.exists() && userSnapshot.data().role === "admin";

        setAuthState({
          isLoading: false,
          user: currentUser,
          isAdmin,
        });
      } catch (error) {
        console.error("Failed to verify route access", error);
        setAuthState({
          isLoading: false,
          user: currentUser,
          isAdmin: false,
        });
      }
    });

    return () => unsubscribe();
  }, [requireAdmin]);

  if (authState.isLoading) {
    return <p className="p-6 text-center">Checking your session...</p>;
  }

  if (!authState.user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requireAdmin && !authState.isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default ProtectedRoute;
