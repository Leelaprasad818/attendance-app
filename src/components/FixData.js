import { useState } from "react";
import { auth, db } from "../services/firebase";
import { collection, getDocs, updateDoc } from "firebase/firestore";

function FixData() {
  const [isFixing, setIsFixing] = useState(false);

  const handleFixData = async () => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      alert("Please sign in before fixing data.");
      return;
    }

    setIsFixing(true);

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

      alert("Data linked successfully");
    } catch (error) {
      console.error("Error fixing data", error);
      alert(error.message || "Unable to fix data for the current user.");
    } finally {
      setIsFixing(false);
    }
  };

  return (
    <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 sm:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.22em] text-amber-600 dark:text-amber-400">
            Fix Data
          </p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
            Link demo data to current user
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-400">
            This temporary tool updates all existing attendance and marks documents so their
            `studentId` matches the currently logged-in user.
          </p>
        </div>

        <button
          type="button"
          onClick={handleFixData}
          disabled={isFixing}
          className="rounded-2xl bg-amber-600 px-5 py-3 font-medium text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-amber-300 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 dark:disabled:bg-amber-800 dark:disabled:text-slate-300"
        >
          {isFixing ? "Fixing..." : "Fix Data for Current User"}
        </button>
      </div>
    </div>
  );
}

export default FixData;
