import { useEffect, useState } from "react";
import { auth, db } from "../services/firebase";
import {
  collection,
  doc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from "firebase/firestore";

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const sectionOptions = ["CSE-A", "CSE-B", "ECE-A", "ECE-B"];
const subjectOptions = [
  { id: "dbms", label: "DBMS" },
  { id: "os", label: "Operating Systems" },
  { id: "cn", label: "Computer Networks" },
  { id: "java", label: "Java Programming" },
];
const hourOptions = ["1", "2", "3", "4", "5", "6"];

function StaffDashboard() {
  const [selectedSection, setSelectedSection] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedHour, setSelectedHour] = useState("");
  const [students, setStudents] = useState([]);
  const [attendanceState, setAttendanceState] = useState({});
  const [status, setStatus] = useState({
    isLoadingStudents: false,
    isSubmitting: false,
  });
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");
  const [today, setToday] = useState("");

  useEffect(() => {
    setToday(formatLocalDate(new Date()));
  }, []);

  const handleStatusChange = (studentId, nextStatus) => {
    setAttendanceState((currentAttendanceState) => ({
      ...currentAttendanceState,
      [studentId]: nextStatus,
    }));
  };

  const handleLoadStudents = async () => {
    if (!selectedSection || !selectedSubject || !selectedHour) {
      setMessage("Please select section, subject, and hour before loading students.");
      setMessageType("error");
      return;
    }

    setStatus((currentStatus) => ({ ...currentStatus, isLoadingStudents: true }));
    setMessage("");

    try {
      const studentsQuery = query(
        collection(db, "users"),
        where("role", "==", "student"),
        where("section", "==", selectedSection)
      );
      const studentsSnapshot = await getDocs(studentsQuery);
      const loadedStudents = studentsSnapshot.docs
        .map((documentSnapshot) => ({
          id: documentSnapshot.id,
          ...documentSnapshot.data(),
        }))
        .sort((firstStudent, secondStudent) =>
          (firstStudent.name || "").localeCompare(secondStudent.name || "")
        );

      setStudents(loadedStudents);
      setAttendanceState(
        loadedStudents.reduce((nextAttendanceState, student) => {
          nextAttendanceState[student.id] = "present";
          return nextAttendanceState;
        }, {})
      );

      if (loadedStudents.length === 0) {
        setMessage("No students found for the selected section.");
        setMessageType("info");
        return;
      }

      setMessage(`Loaded ${loadedStudents.length} students for ${selectedSection}.`);
      setMessageType("success");
    } catch (error) {
      console.error("Error loading students", error);
      setMessage("Unable to load students right now.");
      setMessageType("error");
    } finally {
      setStatus((currentStatus) => ({ ...currentStatus, isLoadingStudents: false }));
    }
  };

  const handleSubmitAttendance = async () => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      setMessage("Staff user not found. Please sign in again.");
      setMessageType("error");
      return;
    }

    if (students.length === 0) {
      setMessage("Load students before submitting attendance.");
      setMessageType("error");
      return;
    }

    setStatus((currentStatus) => ({ ...currentStatus, isSubmitting: true }));
    setMessage("");

    try {
      const submissionResults = await Promise.all(
        students.map(async (student) => {
          const attendanceDocId = `${student.id}_${selectedSubject}_${today}_${selectedHour}`;
          const attendanceRef = doc(db, "attendance", attendanceDocId);

          try {
            await runTransaction(db, async (transaction) => {
              const attendanceSnapshot = await transaction.get(attendanceRef);

              if (attendanceSnapshot.exists()) {
                throw new Error("Attendance already marked");
              }

              transaction.set(attendanceRef, {
                studentId: student.id,
                subjectId: selectedSubject,
                date: today,
                hour: selectedHour,
                status: attendanceState[student.id] || "present",
                markedBy: currentUser.uid,
                timestamp: serverTimestamp(),
              });
            });

            return { studentId: student.id, state: "saved" };
          } catch (error) {
            if (error.message === "Attendance already marked") {
              return { studentId: student.id, state: "duplicate" };
            }

            throw error;
          }
        })
      );

      const duplicateCount = submissionResults.filter((result) => result.state === "duplicate").length;
      const savedCount = submissionResults.filter((result) => result.state === "saved").length;

      if (duplicateCount > 0 && savedCount === 0) {
        setMessage("Attendance already marked.");
        setMessageType("error");
        return;
      }

      if (duplicateCount > 0) {
        setMessage(
          `Attendance saved for ${savedCount} students. Attendance already marked for ${duplicateCount} students.`
        );
        setMessageType("info");
        return;
      }

      setMessage("Attendance submitted successfully.");
      setMessageType("success");
    } catch (error) {
      console.error("Error submitting attendance", error);
      setMessage("Unable to save attendance right now.");
      setMessageType("error");
    } finally {
      setStatus((currentStatus) => ({ ...currentStatus, isSubmitting: false }));
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 px-6 py-10 dark:bg-slate-950 sm:px-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="rounded-[2rem] border border-white/70 bg-white/85 p-8 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/85 sm:p-10">
          <p className="text-sm font-medium uppercase tracking-[0.22em] text-emerald-600 dark:text-emerald-400">
            Staff Portal
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Staff Dashboard
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
            Mark attendance by section, subject, and hour. Student access is blocked at the route
            level, so only staff can open and use this page.
          </p>

          <div className="mt-8 grid gap-4 lg:grid-cols-[repeat(3,minmax(0,1fr))_auto]">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Section
              </span>
              <select
                value={selectedSection}
                onChange={(event) => setSelectedSection(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/10"
              >
                <option value="">Select section</option>
                {sectionOptions.map((sectionOption) => (
                  <option key={sectionOption} value={sectionOption}>
                    {sectionOption}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Subject
              </span>
              <select
                value={selectedSubject}
                onChange={(event) => setSelectedSubject(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/10"
              >
                <option value="">Select subject</option>
                {subjectOptions.map((subjectOption) => (
                  <option key={subjectOption.id} value={subjectOption.id}>
                    {subjectOption.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                Hour
              </span>
              <select
                value={selectedHour}
                onChange={(event) => setSelectedHour(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/10"
              >
                <option value="">Select hour</option>
                {hourOptions.map((hourOption) => (
                  <option key={hourOption} value={hourOption}>
                    Hour {hourOption}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-end">
              <button
                type="button"
                onClick={handleLoadStudents}
                disabled={status.isLoadingStudents}
                className="w-full rounded-2xl bg-emerald-600 px-5 py-3 font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300 dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:disabled:bg-emerald-800"
              >
                {status.isLoadingStudents ? "Loading..." : "Load Students"}
              </button>
            </div>
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="rounded-3xl bg-slate-50 p-6 dark:bg-slate-950/70">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                Signed In As
              </p>
              <p className="mt-2 text-lg font-medium text-slate-900 dark:text-slate-100">
                {auth.currentUser?.email || "Unknown user"}
              </p>
            </div>

            <div className="rounded-3xl bg-slate-50 p-6 dark:bg-slate-950/70">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                Attendance Date
              </p>
              <p className="mt-2 text-lg font-medium text-slate-900 dark:text-slate-100">
                {today || "Loading date..."}
              </p>
            </div>

            <div className="rounded-3xl bg-slate-50 p-6 dark:bg-slate-950/70">
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
                Students Loaded
              </p>
              <p className="mt-2 text-lg font-medium text-slate-900 dark:text-slate-100">
                {students.length}
              </p>
            </div>
          </div>
        </div>

        {message ? (
          <div
            className={`rounded-3xl border px-6 py-4 text-sm ${
              messageType === "error"
                ? "border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200"
                : messageType === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200"
                  : "border-slate-200 bg-white/85 text-slate-700 dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-200"
            }`}
          >
            {message}
          </div>
        ) : null}

        <div className="rounded-[2rem] border border-white/70 bg-white/85 p-8 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/85 sm:p-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-medium uppercase tracking-[0.22em] text-emerald-600 dark:text-emerald-400">
                Attendance Sheet
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
                Mark student attendance
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Choose present or absent for each student, then submit once for the selected
                subject and hour.
              </p>
            </div>

            <button
              type="button"
              onClick={handleSubmitAttendance}
              disabled={status.isSubmitting || students.length === 0}
              className="rounded-2xl bg-slate-900 px-5 py-3 font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300 dark:bg-emerald-500 dark:text-slate-950 dark:hover:bg-emerald-400 dark:disabled:bg-slate-700 dark:disabled:text-slate-300"
            >
              {status.isSubmitting ? "Submitting..." : "Submit Attendance"}
            </button>
          </div>

          {students.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-dashed border-slate-300 px-6 py-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Select a section, subject, and hour, then click Load Students to begin.
            </div>
          ) : (
            <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800">
              <div className="grid grid-cols-[minmax(0,2fr)_auto] gap-4 bg-slate-50 px-5 py-4 text-sm font-semibold text-slate-700 dark:bg-slate-950/70 dark:text-slate-200 sm:grid-cols-[minmax(0,2fr)_auto_auto]">
                <span>Student</span>
                <span className="hidden sm:block">Status</span>
                <span>Actions</span>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {students.map((student) => {
                  const currentStatus = attendanceState[student.id] || "present";

                  return (
                    <div
                      key={student.id}
                      className="grid grid-cols-[minmax(0,2fr)_auto] gap-4 px-5 py-4 dark:bg-slate-900/30 sm:grid-cols-[minmax(0,2fr)_auto_auto] sm:items-center"
                    >
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {student.name || "Unnamed Student"}
                        </p>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          {student.regNo || student.email || student.id}
                        </p>
                      </div>

                      <div className="hidden sm:block">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] ${
                            currentStatus === "present"
                              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                              : "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                          }`}
                        >
                          {currentStatus}
                        </span>
                      </div>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleStatusChange(student.id, "present")}
                          className={`rounded-2xl px-4 py-2 text-sm font-medium transition ${
                            currentStatus === "present"
                              ? "bg-emerald-600 text-white hover:bg-emerald-700"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                          }`}
                        >
                          Present
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(student.id, "absent")}
                          className={`rounded-2xl px-4 py-2 text-sm font-medium transition ${
                            currentStatus === "absent"
                              ? "bg-red-600 text-white hover:bg-red-700"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                          }`}
                        >
                          Absent
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default StaffDashboard;
