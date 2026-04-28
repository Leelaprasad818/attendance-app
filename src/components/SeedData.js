import { useMemo, useState } from "react";
import { auth, db } from "../services/firebase";
import { collection, getDocs, updateDoc } from "firebase/firestore";
import { generateSampleData, getSampleSeedSummary } from "../utils/sampleDataSeeder";

function SeedData() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isFixingData, setIsFixingData] = useState(false);
  const [result, setResult] = useState(null);
  const summary = useMemo(() => getSampleSeedSummary(), []);

  const handleGenerateSampleData = async () => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      alert("Please sign in before generating sample data.");
      return;
    }

    setIsGenerating(true);

    try {
      const nextResult = await generateSampleData({
        markedBy: currentUser.uid,
      });

      setResult(nextResult);
      alert("Sample data generated successfully.");
    } catch (error) {
      console.error("Error generating sample data", error);
      alert(error.message || "Unable to generate sample data.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFixDataForCurrentUser = async () => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      alert("Please sign in before fixing data.");
      return;
    }

    setIsFixingData(true);

    try {
      const [attendanceSnapshot, marksSnapshot] = await Promise.all([
        getDocs(collection(db, "attendance")),
        getDocs(collection(db, "marks")),
      ]);

      await Promise.all(
        attendanceSnapshot.docs.map((documentSnapshot) =>
          updateDoc(documentSnapshot.ref, {
            studentId: currentUser.uid,
          })
        )
      );

      await Promise.all(
        marksSnapshot.docs.map((documentSnapshot) =>
          updateDoc(documentSnapshot.ref, {
            studentId: currentUser.uid,
          })
        )
      );

      alert("Data linked to current user successfully");
    } catch (error) {
      console.error("Error fixing demo data", error);
      alert(error.message || "Unable to fix data for the current user.");
    } finally {
      setIsFixingData(false);
    }
  };

  return (
    <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.22em] text-emerald-600 dark:text-emerald-400">
            Seed Data
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Generate sample data
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
            This temporary button creates 30 sample students, 30 days of attendance for DBMS and
            OS, and marks for the same two subjects.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleGenerateSampleData}
            disabled={isGenerating || isFixingData}
            className="rounded-2xl bg-emerald-600 px-5 py-3 font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300 dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:disabled:bg-emerald-800"
          >
            {isGenerating ? "Generating..." : "Generate Sample Data"}
          </button>

          <button
            type="button"
            onClick={handleFixDataForCurrentUser}
            disabled={isGenerating || isFixingData}
            className="rounded-2xl bg-slate-900 px-5 py-3 font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-300 dark:bg-slate-200 dark:text-slate-950 dark:hover:bg-white dark:disabled:bg-slate-700 dark:disabled:text-slate-300"
          >
            {isFixingData ? "Fixing..." : "Fix Data for Current User"}
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-3xl bg-slate-50 p-5 dark:bg-slate-950/70">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            Sections
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {summary.sections}
          </p>
        </div>

        <div className="rounded-3xl bg-slate-50 p-5 dark:bg-slate-950/70">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            Students
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {summary.students}
          </p>
        </div>

        <div className="rounded-3xl bg-slate-50 p-5 dark:bg-slate-950/70">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            Attendance Docs
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {summary.attendance}
          </p>
        </div>

        <div className="rounded-3xl bg-slate-50 p-5 dark:bg-slate-950/70">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
            Marks Docs
          </p>
          <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {summary.marks}
          </p>
        </div>
      </div>

      {result ? (
        <div className="mt-6 rounded-3xl bg-emerald-50 p-5 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
          Created or refreshed {result.users} user docs, {result.attendance} attendance docs, and{" "}
          {result.marks} marks docs.
        </div>
      ) : null}
    </div>
  );
}

export default SeedData;
