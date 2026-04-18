import { useEffect, useState } from "react";
import { auth } from "../services/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { Navigate } from "react-router-dom";

function ProtectedRoute({ children }) {
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
    });

    return () => unsubscribe();
  }, []);

  // 🔹 While checking auth
  if (user === undefined) {
    return <p>Loading...</p>;
  }

  // 🔹 Not logged in → redirect
  if (!user) {
    return <Navigate to="/" />;
  }

  // 🔹 Logged in → show page
  return children;
}

export default ProtectedRoute;