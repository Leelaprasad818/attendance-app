import { useEffect, useState } from "react";
import { auth, db } from "../services/firebase";
import { doc, getDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import { saveUserWithUniqueFields } from "../utils/uniqueFields";

function StaffProfile() {
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    department: "",
    subjectsHandling: "",
  });
  const [status, setStatus] = useState({
    isLoading: true,
    isSaving: false,
  });
  const [errorMessage, setErrorMessage] = useState("");
  const [existingUniqueValues, setExistingUniqueValues] = useState({
    staffId: "",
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

        if (userData.role !== "staff") {
          navigate("/student-profile", { replace: true });
          return;
        }

        setFormData({
          name: userData.name || "",
          phone: userData.phone || "",
          department: userData.department || "",
          subjectsHandling: userData.subjectsHandling || "",
        });
        setExistingUniqueValues({
          staffId: userData.staffId || "",
          phone: userData.phone || "",
        });
      } catch (error) {
        console.error("Error loading staff profile", error);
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
    const trimmedDepartment = formData.department.trim();
    const trimmedSubjectsHandling = formData.subjectsHandling.trim();

    if (!currentUser) {
      setErrorMessage("User not found. Please sign in again.");
      return;
    }

    if (!trimmedName || !trimmedPhone || !trimmedDepartment || !trimmedSubjectsHandling) {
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
          department: trimmedDepartment,
          subjectsHandling: trimmedSubjectsHandling,
        },
        staffId: existingUniqueValues.staffId,
        phone: trimmedPhone,
        previousStaffId: existingUniqueValues.staffId,
        previousPhone: existingUniqueValues.phone,
      });

      setExistingUniqueValues((currentValues) => ({
        ...currentValues,
        phone: trimmedPhone,
      }));

      navigate("/staff-dashboard", { replace: true });
    } catch (error) {
      console.error("Error saving staff profile", error);
      setErrorMessage(error.message || "Unable to save your profile right now.");
    } finally {
      setStatus((currentStatus) => ({ ...currentStatus, isSaving: false }));
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.22em] text-emerald-600 dark:text-emerald-400">
            Staff Profile
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Complete your profile
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Add your staff details so your account can move into the staff dashboard with the
            right academic context.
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
                  className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/10"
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
                  className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/10"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Department
                </span>
                <input
                  value={formData.department}
                  onChange={handleChange("department")}
                  placeholder="Enter your department"
                  className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/10"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Subjects Handling
                </span>
                <input
                  value={formData.subjectsHandling}
                  onChange={handleChange("subjectsHandling")}
                  placeholder="Enter subjects handling"
                  className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-emerald-400 dark:focus:ring-emerald-500/10"
                />
              </label>

              <div className="md:col-span-2 flex justify-end">
                <button
                  onClick={handleSave}
                  disabled={status.isSaving}
                  className="rounded-2xl bg-emerald-600 px-5 py-3 font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-emerald-300 dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:disabled:bg-emerald-800"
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

export default StaffProfile;
