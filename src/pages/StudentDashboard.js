import { useEffect, useMemo, useState } from "react";
import { auth, db } from "../services/firebase";
import { collection, getDocs, query, where } from "firebase/firestore";
import Layout from "../components/Layout";
import { Bar } from "react-chartjs-2";
import {
  BarElement,
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

function toTitleCase(value) {
  return value
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatPercentage(value) {
  return `${value.toFixed(1)}%`;
}

function getAttendanceTone(percentage) {
  if (percentage >= 85) {
    return "text-emerald-600 dark:text-emerald-300";
  }

  if (percentage >= 70) {
    return "text-amber-600 dark:text-amber-300";
  }

  return "text-red-600 dark:text-red-300";
}

function buildAttendanceSummary(attendanceRecords) {
  const bySubject = new Map();
  let presentCount = 0;

  attendanceRecords.forEach((record) => {
    const subjectId = record.subjectId || "general";
    const subjectName = record.subjectName || toTitleCase(subjectId);
    const existingSubject = bySubject.get(subjectId) || {
      subjectId,
      subjectName,
      present: 0,
      total: 0,
    };

    existingSubject.total += 1;
    if (record.status === "present") {
      existingSubject.present += 1;
      presentCount += 1;
    }
    bySubject.set(subjectId, existingSubject);
  });

  const subjectBreakdown = Array.from(bySubject.values())
    .map((subjectItem) => ({
      ...subjectItem,
      percentage: subjectItem.total > 0 ? (subjectItem.present / subjectItem.total) * 100 : 0,
    }))
    .sort((firstItem, secondItem) => secondItem.percentage - firstItem.percentage);

  return {
    subjectBreakdown,
    overallPercentage:
      attendanceRecords.length > 0 ? (presentCount / attendanceRecords.length) * 100 : 0,
    totalClasses: attendanceRecords.length,
  };
}

function StudentDashboard() {
  const [dashboardState, setDashboardState] = useState({
    isLoading: true,
    userData: null,
    attendanceRecords: [],
    marksRecords: [],
    errorMessage: "",
  });

  useEffect(() => {
    const loadDashboard = async () => {
      const currentUser = auth.currentUser;

      if (!currentUser) {
        setDashboardState({
          isLoading: false,
          userData: null,
          attendanceRecords: [],
          marksRecords: [],
          errorMessage: "User not found. Please sign in again.",
        });
        return;
      }

      try {
        const [userSnapshot, attendanceSnapshot, marksSnapshot] = await Promise.all([
          getDocs(query(collection(db, "users"), where("uid", "==", currentUser.uid))),
          getDocs(query(collection(db, "attendance"), where("studentId", "==", currentUser.uid))),
          getDocs(query(collection(db, "marks"), where("studentId", "==", currentUser.uid))),
        ]);

        const userData = userSnapshot.empty ? null : userSnapshot.docs[0].data();
        const attendanceRecords = attendanceSnapshot.docs.map((documentSnapshot) => ({
          id: documentSnapshot.id,
          ...documentSnapshot.data(),
        }));
        const marksRecords = marksSnapshot.docs
          .map((documentSnapshot) => ({
            id: documentSnapshot.id,
            ...documentSnapshot.data(),
          }))
          .sort((firstItem, secondItem) =>
            (firstItem.subjectName || firstItem.subjectId || "").localeCompare(
              secondItem.subjectName || secondItem.subjectId || ""
            )
          );

        setDashboardState({
          isLoading: false,
          userData,
          attendanceRecords,
          marksRecords,
          errorMessage: "",
        });
      } catch (error) {
        console.error("Error loading student dashboard", error);
        setDashboardState({
          isLoading: false,
          userData: null,
          attendanceRecords: [],
          marksRecords: [],
          errorMessage: "Unable to load your dashboard right now.",
        });
      }
    };

    loadDashboard();
  }, []);

  const attendanceSummary = useMemo(
    () => buildAttendanceSummary(dashboardState.attendanceRecords),
    [dashboardState.attendanceRecords]
  );

  const attendanceChartData = useMemo(
    () => ({
      labels: attendanceSummary.subjectBreakdown.map((item) => item.subjectName),
      datasets: [
        {
          label: "Attendance %",
          data: attendanceSummary.subjectBreakdown.map((item) => Number(item.percentage.toFixed(1))),
          borderColor: "#2563eb",
          backgroundColor: "rgba(37, 99, 235, 0.75)",
          borderRadius: 10,
        },
      ],
    }),
    [attendanceSummary.subjectBreakdown]
  );

  const attendanceChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          labels: {
            color: "#64748b",
          },
        },
      },
      scales: {
        y: {
          min: 0,
          max: 100,
          ticks: {
            callback: (value) => `${value}%`,
            color: "#64748b",
          },
          grid: {
            color: "rgba(148, 163, 184, 0.18)",
          },
        },
        x: {
          ticks: {
            color: "#64748b",
          },
          grid: {
            display: false,
          },
        },
      },
    }),
    []
  );

  if (dashboardState.isLoading) {
    return (
      <Layout>
        <div className="rounded-[1.75rem] border border-slate-200 bg-white/80 p-8 text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
          Loading your analytics...
        </div>
      </Layout>
    );
  }

  if (dashboardState.errorMessage) {
    return (
      <Layout>
        <div className="rounded-[1.75rem] border border-red-200 bg-red-50 p-8 text-red-700 shadow-sm dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
          {dashboardState.errorMessage}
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
              Student Analytics
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">
              Student Dashboard
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-600 dark:text-slate-400">
              Review your subject-wise attendance, overall attendance percentage, trend over
              recent classes, and current marks with grades.
            </p>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
              Student
            </p>
            <p className="mt-3 text-xl font-semibold text-slate-900 dark:text-slate-100">
              {dashboardState.userData?.name || auth.currentUser?.email || "Student"}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {dashboardState.userData?.section || "Section unavailable"}
            </p>
          </div>

          <div className="rounded-[1.75rem] border border-white/70 bg-gradient-to-br from-blue-600 via-cyan-500 to-violet-600 p-6 text-white shadow-soft">
            <p className="text-xs uppercase tracking-[0.2em] text-white/70">Overall Attendance</p>
            <p className="mt-4 text-4xl font-semibold">
              {formatPercentage(attendanceSummary.overallPercentage)}
            </p>
            <p className="mt-3 text-sm text-white/80">
              Based on {attendanceSummary.totalClasses} recorded classes.
            </p>
          </div>

          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
              Subjects Tracked
            </p>
            <p className="mt-4 text-4xl font-semibold text-slate-900 dark:text-slate-100">
              {attendanceSummary.subjectBreakdown.length}
            </p>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              Attendance grouped subject-wise.
            </p>
          </div>

          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
              Marks Available
            </p>
            <p className="mt-4 text-4xl font-semibold text-slate-900 dark:text-slate-100">
              {dashboardState.marksRecords.length}
            </p>
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              Subject-wise marks and grades.
            </p>
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                Attendance Chart
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Subject-wise attendance percentages visualized as a bar chart.
              </p>
            </div>

            {attendanceSummary.subjectBreakdown.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 px-6 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                No attendance data available yet.
              </div>
            ) : (
              <div className="h-80">
                <Bar data={attendanceChartData} options={attendanceChartOptions} />
              </div>
            )}
          </div>

          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                Subject Attendance
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Attendance percentage grouped by subject.
              </p>
            </div>

            {attendanceSummary.subjectBreakdown.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 px-6 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                No subject attendance records found.
              </div>
            ) : (
              <div className="space-y-4">
                {attendanceSummary.subjectBreakdown.map((subjectItem) => (
                  <div
                    key={subjectItem.subjectId}
                    className="rounded-3xl bg-slate-50 p-5 dark:bg-slate-950/70"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {subjectItem.subjectName}
                        </p>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          Present {subjectItem.present} of {subjectItem.total} classes
                        </p>
                      </div>
                      <p className={`text-lg font-semibold ${getAttendanceTone(subjectItem.percentage)}`}>
                        {formatPercentage(subjectItem.percentage)}
                      </p>
                    </div>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{ width: `${Math.min(subjectItem.percentage, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 sm:p-8">
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              Marks Overview
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Subject-wise marks and grades pulled from Firestore.
            </p>
          </div>

          {dashboardState.marksRecords.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 px-6 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              No marks records found.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {dashboardState.marksRecords.map((marksItem) => (
                <div
                  key={marksItem.id}
                  className="rounded-3xl bg-slate-50 p-5 dark:bg-slate-950/70"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {marksItem.subjectName || toTitleCase(marksItem.subjectId || "subject")}
                      </p>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {marksItem.semester ? `Semester ${marksItem.semester}` : "Current record"}
                      </p>
                    </div>
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                      Grade {marksItem.grade || "-"}
                    </span>
                  </div>

                  <div className="mt-5 flex items-end justify-between">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                        Marks
                      </p>
                      <p className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">
                        {marksItem.marks}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                        Performance
                      </p>
                      <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                        {marksItem.marks >= 85
                          ? "Excellent"
                          : marksItem.marks >= 70
                            ? "On Track"
                            : "Needs Focus"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}

export default StudentDashboard;
