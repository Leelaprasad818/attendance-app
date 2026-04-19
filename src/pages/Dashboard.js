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
  const attendanceStatus =
    Number(percentage) >= 85
      ? "Excellent"
      : Number(percentage) >= 65
        ? "On Track"
        : "Needs Attention";

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.22em] text-blue-600 dark:text-cyan-400">
              Overview
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">
              Dashboard
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
              Keep track of your attendance streak, monthly performance, and personal account data.
            </p>
          </div>

          <button
            onClick={handleAttendance}
            disabled={status.isSubmitting || todayAlreadyMarked}
            className="inline-flex items-center justify-center rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300 dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:disabled:bg-emerald-800"
          >
            {todayAlreadyMarked
              ? "Marked for today"
              : status.isSubmitting
                ? "Marking..."
                : "Mark Attendance"}
          </button>
        </div>

        {status.isLoading ? (
          <div className="rounded-[1.75rem] border border-slate-200 bg-white/80 p-8 text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
            Loading your attendance...
          </div>
        ) : (
          <div className="grid gap-5 xl:grid-cols-3">
            <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 xl:col-span-1">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  Account Snapshot
                </h2>
                <div className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                  Active
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                    Email
                  </p>
                  <p className="mt-2 font-medium text-slate-900 dark:text-slate-100">
                    {userData?.email || auth.currentUser?.email}
                  </p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                    Role
                  </p>
                  <p className="mt-2 font-medium capitalize text-slate-900 dark:text-slate-100">
                    {userData?.role || "student"}
                  </p>
                </div>

                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                    Name
                  </p>
                  <p className="mt-2 font-medium text-slate-900 dark:text-slate-100">
                    {userData?.name || "Update your profile"}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 xl:col-span-2">
              <div className="rounded-[1.75rem] border border-white/70 bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 p-6 text-white shadow-soft">
                <p className="text-xs uppercase tracking-[0.2em] text-white/70">Attendance Rate</p>
                <p className="mt-5 text-5xl font-semibold">{percentage}%</p>
                <p className="mt-4 max-w-xs text-sm leading-6 text-white/80">
                  Calculated from working days completed in the current month.
                </p>
              </div>

              <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
                <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                  Monthly Summary
                </p>
                <div className="mt-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Days Present</span>
                    <span className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {monthlyAttendanceCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Working Days</span>
                    <span className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {workingDaysSoFar}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-slate-600 dark:text-slate-400">Status</span>
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                      {attendanceStatus}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 xl:col-span-3">
              <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                    Attendance History
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                    A running log of your recorded attendance dates.
                  </p>
                </div>

                <div className="rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {attendance.length} Records
                </div>
              </div>

              {attendance.length > 0 ? (
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {attendance.map((item) => (
                    <div
                      key={`${item.uid}-${item.date}`}
                      className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 transition hover:border-blue-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950/60 dark:hover:border-cyan-500/40 dark:hover:bg-slate-950"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {item.date}
                        </span>
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                          Present
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center text-slate-600 dark:border-slate-700 dark:text-slate-400">
                  No attendance records yet. Mark today to start your history.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default Dashboard;
