import { useEffect, useState } from "react";
import { db } from "../services/firebase";
import { collection, getDocs } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";

function Admin() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "users"));
        const data = querySnapshot.docs
          .map((documentSnapshot) => documentSnapshot.data())
          .sort((firstUser, secondUser) => firstUser.email.localeCompare(secondUser.email));

        setUsers(data);
      } catch (error) {
        console.error("Admin Error:", error);
        alert("Something went wrong while loading users.");
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="rounded-2xl bg-white p-8 text-center shadow">
          <h2 className="text-xl font-semibold text-slate-900">Loading admin panel...</h2>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div className="rounded-2xl bg-white p-6 shadow">
          <h1 className="text-3xl font-bold text-slate-900">Admin Dashboard</h1>
          <p className="mt-2 text-sm text-slate-600">
            Review all registered users and inspect individual attendance records.
          </p>
        </div>

        <div className="space-y-3">
          {users.map((user) => (
            <div
              key={user.uid}
              className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-semibold text-slate-900">{user.email}</p>
                <p className="text-sm capitalize text-slate-600">Role: {user.role}</p>
              </div>

              <button
                onClick={() => navigate(`/user/${user.uid}`)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-white transition hover:bg-blue-700"
              >
                View Attendance
              </button>
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}

export default Admin;
