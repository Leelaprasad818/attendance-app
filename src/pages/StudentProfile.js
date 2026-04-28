import { useEffect, useState } from "react";
import { auth, db } from "../services/firebase";
import { doc, getDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import { saveUserWithUniqueFields } from "../utils/uniqueFields";

function StudentProfile() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    section: "",
    yearSemester: "",
    branch: "",
  });
  const [status, setStatus] = useState({
    isLoading: true,
    isSaving: false,
  });
  const [errorMessage, setErrorMessage] = useState("");
  const [existingUniqueValues, setExistingUniqueValues] = useState({
    regNo: "",
    phone: "",
  });
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      const currentUser = auth.currentUser;

      if (!currentUser) {
        setErrorMessage("User not found. Please sign in again.");
        setStatus((currentStatus) => ({ ...currentStatus, isLoading: false }));
        return;
      }

      try {
        const userSnapshot = await getDoc(doc(db, "users", currentUser.uid));

        if (!userSnapshot.exists()) {
          setErrorMessage("User profile not found.");
          return;
        }

        const userData = userSnapshot.data();

        if (userData.role !== "student") {
          navigate("/staff-profile", { replace: true });
          return;
        }

        setFormData({
          name: userData.name || "",
          phone: userData.phone || "",
          section: userData.section || "",
          yearSemester: userData.yearSemester || "",
          branch: userData.branch || "",
        });
        setExistingUniqueValues({
          regNo: userData.regNo || "",
          phone: userData.phone || "",
        });
      } catch (error) {
        console.error("Error loading student profile", error);
        setErrorMessage("Unable to load your profile right now.");
      } finally {
        setStatus((currentStatus) => ({ ...currentStatus, isLoading: false }));
      }
    };

    fetchProfile();
  }, [navigate]);

  const handleChange = (fieldName) => (event) => {
    setFormData((currentFormData) => ({
      ...currentFormData,
      [fieldName]: event.target.value,
    }));
  };

  const handleSave = async () => {
    const currentUser = auth.currentUser;
    const trimmedName = formData.name.trim();
    const trimmedPhone = formData.phone.trim();
    const trimmedSection = formData.section.trim();
    const trimmedYearSemester = formData.yearSemester.trim();
    const trimmedBranch = formData.branch.trim();

    if (!currentUser) {
      setErrorMessage("User not found. Please sign in again.");
      return;
    }

    if (
      !trimmedName ||
      !trimmedPhone ||
      !trimmedSection ||
      !trimmedYearSemester ||
      !trimmedBranch
    ) {
      setErrorMessage("Please fill in all required fields.");
      return;
    }

    setErrorMessage("");
    setStatus((currentStatus) => ({ ...currentStatus, isSaving: true }));

    try {
      await saveUserWithUniqueFields({
        uid: currentUser.uid,
        userData: {
          name: trimmedName,
          phone: trimmedPhone,
          section: trimmedSection,
          yearSemester: trimmedYearSemester,
          branch: trimmedBranch,
        },
        regNo: existingUniqueValues.regNo,
        phone: trimmedPhone,
        previousRegNo: existingUniqueValues.regNo,
        previousPhone: existingUniqueValues.phone,
      });

      setExistingUniqueValues((currentValues) => ({
        ...currentValues,
        phone: trimmedPhone,
      }));

      navigate("/student-dashboard", { replace: true });
    } catch (error) {
      console.error("Error saving student profile", error);
      setErrorMessage(error.message || "Unable to save your profile right now.");
    } finally {
      setStatus((currentStatus) => ({ ...currentStatus, isSaving: false }));
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.22em] text-blue-600 dark:text-cyan-400">
            Student Profile
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Complete your profile
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Add your academic details so we can route you into the student dashboard with the
            right information on file.
          </p>
        </div>

        {status.isLoading ? (
          <div className="rounded-[1.75rem] border border-slate-200 bg-white/80 p-8 text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
            Loading your profile form...
          </div>
        ) : (
          <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 sm:p-8">
            <div className="grid gap-5 md:grid-cols-2">
              {errorMessage ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200 md:col-span-2">
                  {errorMessage}
                </div>
              ) : null}

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Name
                </span>
                <input
                  value={formData.name}
                  onChange={handleChange("name")}
                  placeholder="Enter your full name"
                  className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/10"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Phone
                </span>
                <input
                  value={formData.phone}
                  onChange={handleChange("phone")}
                  placeholder="Enter your phone number"
                  className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/10"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Section
                </span>
                <input
                  value={formData.section}
                  onChange={handleChange("section")}
                  placeholder="Enter your section"
                  className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/10"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Year / Semester
                </span>
                <input
                  value={formData.yearSemester}
                  onChange={handleChange("yearSemester")}
                  placeholder="Enter your year or semester"
                  className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/10"
                />
              </label>

              <label className="block md:col-span-2">
                <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Branch
                </span>
                <input
                  value={formData.branch}
                  onChange={handleChange("branch")}
                  placeholder="Enter your branch"
                  className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/10"
                />
              </label>

              <div className="md:col-span-2 flex justify-end">
                <button
                  onClick={handleSave}
                  disabled={status.isSaving}
                  className="rounded-2xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300 dark:disabled:bg-cyan-800"
                >
                  {status.isSaving ? "Saving..." : "Save and Continue"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default StudentProfile;
