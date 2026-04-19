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
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.22em] text-blue-600 dark:text-cyan-400">
              Admin Access
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">
              Admin Dashboard
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Review all registered users and inspect individual attendance records.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-sm text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
            {users.length} registered users
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {users.map((user) => (
            <div
              key={user.uid}
              className="rounded-[1.75rem] border border-white/70 bg-white/80 p-5 shadow-soft backdrop-blur transition hover:-translate-y-0.5 dark:border-slate-800 dark:bg-slate-900/80"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-500 via-cyan-400 to-violet-500 text-sm font-semibold text-white">
                    {user.imageURL ? (
                      <img
                        src={user.imageURL}
                        alt={user.email}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (user.name || user.email || "U").charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                      {user.name || "Unnamed User"}
                    </p>
                    <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                      {user.email}
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {user.role}
                </span>
              </div>

              <div className="mt-6 grid gap-3 rounded-2xl bg-slate-50/90 p-4 dark:bg-slate-950/60">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">Phone</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {user.phone || "-"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500 dark:text-slate-400">Education</span>
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {user.education || "-"}
                  </span>
                </div>
              </div>

              <button
                onClick={() => navigate(`/user/${user.uid}`)}
                className="mt-6 w-full rounded-2xl bg-blue-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-blue-700 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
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
