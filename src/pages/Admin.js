import { useEffect, useState } from "react";
import { auth, db } from "../services/firebase";
import { collection, getDocs, doc, getDoc } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import Layout from "../components/Layout";

function Admin() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true); // ✅ added
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      try {
        if (!user) {
          navigate("/");
          return;
        }

        // 🔍 Get user role safely
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);

        if (!docSnap.exists()) {
          alert("No user data found");
          navigate("/");
          return;
        }

        const userData = docSnap.data();
        console.log("User data:", userData); // debug

        if (userData.role !== "admin") {
          alert("Access Denied ❌");
          navigate("/");
          return;
        }

        // ✅ Fetch users
        const querySnapshot = await getDocs(collection(db, "users"));
        const data = querySnapshot.docs.map((doc) => doc.data());

        setUsers(data);
        setLoading(false);
      } catch (error) {
        console.log("Admin Error:", error);
        alert("Something went wrong");
        navigate("/");
      }
    });

    return () => unsubscribe();
  }, [navigate]);

  // ✅ Loading UI (prevents blank page)
  if (loading) {
    return <h2 style={{ textAlign: "center" }}>Loading Admin...</h2>;
  }

  return (
  <Layout>
    <div className="text-center mt-10">
      <h1>Admin Dashboard</h1>

      {users.map((user, index) => (
        <div key={index} className="border p-3 m-3">
          <p>{user.email} - {user.role}</p>

          <button onClick={() => navigate(`/user/${user.uid}`)}>
            View Attendance
          </button>
        </div>
      ))}
    </div>
  </Layout>
);
}

export default Admin;