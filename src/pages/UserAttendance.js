import { useEffect, useState } from "react";
import { db } from "../services/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { useNavigate, useParams } from "react-router-dom";
import Layout from "../components/Layout";

function UserAttendance() {
  const { uid } = useParams();
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAttendance = async () => {
      try {
        const attendanceQuery = query(collection(db, "attendance"), where("uid", "==", uid));
        const querySnapshot = await getDocs(attendanceQuery);
        const data = querySnapshot.docs
          .map((docSnapshot) => docSnapshot.data())
          .sort((firstItem, secondItem) => secondItem.date.localeCompare(firstItem.date));

        setAttendance(data);
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, [uid]);

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">User Attendance</h1>
            <p className="mt-2 text-sm text-slate-600">Attendance history for user ID: {uid}</p>
          </div>

          <button
            onClick={() => navigate("/admin")}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700"
          >
            Back to Admin
          </button>
        </div>

        <div className="rounded-2xl bg-white p-6 shadow">
          {loading ? (
            <p className="text-slate-600">Loading attendance records...</p>
          ) : attendance.length > 0 ? (
            <div className="space-y-3">
              {attendance.map((item) => (
                <div
                  key={`${item.uid}-${item.date}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-4"
                >
                  <span className="font-medium text-slate-900">{item.date}</span>
                  <span className="text-xs uppercase tracking-wide text-emerald-600">
                    Present
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-slate-600">No attendance found.</p>
          )}
        </div>
      </div>
    </Layout>
  );
}

export default UserAttendance;
