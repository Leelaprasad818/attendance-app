import { useEffect, useState } from "react";
import { auth, db } from "../services/firebase";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import Layout from "../components/Layout";

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getWorkingDaysSoFar(date) {
  const current = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  let workingDays = 0;

  while (current <= end) {
    const dayOfWeek = current.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      workingDays += 1;
    }
    current.setDate(current.getDate() + 1);
  }

  return workingDays;
}

function Dashboard() {
  const [userData, setUserData] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [status, setStatus] = useState({
    isLoading: true,
    isSubmitting: false,
  });

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setUserData(null);
        setAttendance([]);
        setStatus((currentStatus) => ({ ...currentStatus, isLoading: false }));
        return;
      }

      try {
        const userSnapshot = await getDoc(doc(db, "users", user.uid));
        if (userSnapshot.exists()) {
          setUserData(userSnapshot.data());
        }

        const attendanceQuery = query(
          collection(db, "attendance"),
          where("uid", "==", user.uid)
        );
        const attendanceSnapshot = await getDocs(attendanceQuery);
        const attendanceData = attendanceSnapshot.docs
          .map((documentSnapshot) => documentSnapshot.data())
          .sort((firstItem, secondItem) => secondItem.date.localeCompare(firstItem.date));

        setAttendance(attendanceData);
      } catch (error) {
        console.error("Error loading dashboard", error);
        alert("We couldn't load your dashboard right now.");
      } finally {
        setStatus((currentStatus) => ({ ...currentStatus, isLoading: false }));
      }
    });

    return () => unsubscribe();
  }, []);

  const handleAttendance = async () => {
    const user = auth.currentUser;
    if (!user) {
      alert("User not found");
      return;
    }

    const today = formatLocalDate(new Date());
    const attendanceRef = doc(db, "attendance", `${user.uid}_${today}`);

    setStatus((currentStatus) => ({ ...currentStatus, isSubmitting: true }));

    try {
      const attendanceSnapshot = await getDoc(attendanceRef);

      if (attendanceSnapshot.exists()) {
        alert("Attendance already marked today.");
        return;
      }

      await setDoc(attendanceRef, {
        uid: user.uid,
        date: today,
        createdAt: serverTimestamp(),
      });

      setAttendance((currentAttendance) => {
        const nextAttendance = [{ uid: user.uid, date: today }, ...currentAttendance];
        return nextAttendance.sort((firstItem, secondItem) =>
          secondItem.date.localeCompare(firstItem.date)
        );
      });
      alert("Attendance marked successfully.");
    } catch (error) {
      console.error("Error marking attendance", error);
      alert("Error marking attendance");
    } finally {
      setStatus((currentStatus) => ({ ...currentStatus, isSubmitting: false }));
    }
  };

  const currentMonthPrefix = formatLocalDate(new Date()).slice(0, 7);
  const monthlyAttendanceCount = attendance.filter((item) =>
    item.date.startsWith(currentMonthPrefix)
  ).length;
  const workingDaysSoFar = getWorkingDaysSoFar(new Date());
  const percentage =
    workingDaysSoFar > 0 ? ((monthlyAttendanceCount / workingDaysSoFar) * 100).toFixed(1) : "0.0";
  const todayAlreadyMarked = attendance.some(
    (item) => item.date === formatLocalDate(new Date())
  );

  return (
    <Layout>
      <div className="min-h-screen p-6">
        <h1 className="mb-6 text-3xl font-bold">Dashboard</h1>

        {status.isLoading ? (
          <p>Loading your attendance...</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded bg-white p-4 shadow">
              <h2 className="mb-3 text-xl font-semibold">Account</h2>
              <p className="text-sm text-slate-600">Email</p>
              <p className="mb-3 font-medium text-slate-900">
                {userData?.email || auth.currentUser?.email}
              </p>
              <p className="text-sm text-slate-600">Role</p>
              <p className="font-medium capitalize text-slate-900">
                {userData?.role || "student"}
              </p>
            </div>

            <div className="rounded bg-white p-4 shadow">
              <h2 className="mb-3 text-xl font-semibold">This Month</h2>
              <p className="text-3xl font-bold text-slate-900">{percentage}%</p>
              <p className="mt-2 text-sm text-slate-600">
                {monthlyAttendanceCount} days present out of {workingDaysSoFar} working days so far
              </p>
            </div>

            <div className="rounded bg-white p-4 shadow md:col-span-2">
              <div className="mb-4 flex items-center justify-between gap-4">
                <h2 className="text-xl font-semibold">Attendance History</h2>
                <button
                  onClick={handleAttendance}
                  disabled={status.isSubmitting || todayAlreadyMarked}
                  className="rounded bg-emerald-600 px-4 py-2 text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300"
                >
                  {todayAlreadyMarked
                    ? "Marked for today"
                    : status.isSubmitting
                      ? "Marking..."
                      : "Mark Attendance"}
                </button>
              </div>

              {attendance.length > 0 ? (
                <div className="space-y-2">
                  {attendance.map((item) => (
                    <div
                      key={`${item.uid}-${item.date}`}
                      className="flex items-center justify-between rounded border border-slate-200 p-3"
                    >
                      <span className="font-medium text-slate-900">{item.date}</span>
                      <span className="text-xs uppercase tracking-wide text-emerald-600">
                        Present
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-600">No attendance records yet.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default Dashboard;
