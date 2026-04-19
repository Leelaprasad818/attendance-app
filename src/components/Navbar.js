import { Link } from "react-router-dom";
import { auth, db } from "../services/firebase";
import { signOut, onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists() && docSnap.data().role === "admin") {
          setIsAdmin(true);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  return (
    <div className="w-full bg-blue-600 text-white p-4 flex justify-between">
      <h1 className="font-bold">Attendance App</h1>

      <div className="space-x-4">
        <Link to="/dashboard" className="hover:underline">
          Dashboard
        </Link>

        {/* ✅ Show only if admin */}
        {isAdmin && (
          <Link to="/admin" className="hover:underline">
            Admin
          </Link>
        )}
        <Link to="/profile" className="hover:underline">
  Profile
</Link>

        <button onClick={handleLogout} className="hover:underline">
          Logout
        </button>
      </div>
    </div>
  );
}

export default Navbar;