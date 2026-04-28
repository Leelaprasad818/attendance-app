import { useEffect, useState } from "react";
import { auth, db } from "../services/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { Navigate, useLocation } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";

function ProtectedRoute({ children, requireAdmin = false, allowedRoles = [] }) {
  const [authState, setAuthState] = useState({
    isLoading: true,
    user: null,
    isAdmin: false,
    role: null,
  });
  const location = useLocation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        setAuthState({
          isLoading: false,
          user: null,
          isAdmin: false,
          role: null,
        });
        return;
      }

      if (!requireAdmin && allowedRoles.length === 0) {
        setAuthState({
          isLoading: false,
          user: currentUser,
          isAdmin: false,
          role: null,
        });
        return;
      }

      try {
        const userSnapshot = await getDoc(doc(db, "users", currentUser.uid));
        const userRole = userSnapshot.exists() ? userSnapshot.data().role : null;
        const isAdmin = userRole === "admin";

        setAuthState({
          isLoading: false,
          user: currentUser,
          isAdmin,
          role: userRole,
        });
      } catch (error) {
        console.error("Failed to verify route access", error);
        setAuthState({
          isLoading: false,
          user: currentUser,
          isAdmin: false,
          role: null,
        });
      }
    });

    return () => unsubscribe();
  }, [allowedRoles, requireAdmin]);

  if (authState.isLoading) {
    return <p className="p-6 text-center">Checking your session...</p>;
  }

  if (!authState.user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (requireAdmin && !authState.isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(authState.role)) {
    const fallbackRoute =
      authState.role === "staff" ? "/staff-dashboard" : "/student-dashboard";
    return <Navigate to={fallbackRoute} replace />;
  }

  return children;
}

export default ProtectedRoute;
