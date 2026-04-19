import { useEffect, useRef, useState } from "react";
import { auth, db } from "../services/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import Layout from "../components/Layout";

function Profile() {
  const [userData, setUserData] = useState(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [education, setEducation] = useState("");
  const [email, setEmail] = useState("");
  const [previewURL, setPreviewURL] = useState("");
  const [status, setStatus] = useState({
    isLoading: true,
    isSaving: false,
  });
  const previewUrlRef = useRef("");

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }

      const previewUrl = URL.createObjectURL(file);
      previewUrlRef.current = previewUrl;
      setPreviewURL(previewUrl);
    }
  };

  const handleSave = async () => {
    const user = auth.currentUser;
    if (!user) {
      alert("User not logged in");
      return;
    }

    setStatus((currentStatus) => ({ ...currentStatus, isSaving: true }));

    try {
      const docRef = doc(db, "users", user.uid);
      await updateDoc(docRef, {
        name,
        phone,
        address,
        education,
        email,
      });

      setUserData((currentUserData) => ({
        ...currentUserData,
        name,
        phone,
        address,
        education,
        email,
      }));
      alert("Profile Updated ✅");
    } catch (error) {
      console.error(error);
      alert("Error updating profile");
    } finally {
      setStatus((currentStatus) => ({ ...currentStatus, isSaving: false }));
    }
  };

  useEffect(() => {
    const fetchUser = async () => {
      const user = auth.currentUser;

      try {
        if (user) {
          const docRef = doc(db, "users", user.uid);
          const docSnap = await getDoc(docRef);

          if (docSnap.exists()) {
            const data = docSnap.data();
            setUserData(data);
            setName(data.name || "");
            setPhone(data.phone || "");
            setAddress(data.address || "");
            setEducation(data.education || "");
            setEmail(data.email || user.email || "");
          }
        }
      } finally {
        setStatus((currentStatus) => ({ ...currentStatus, isLoading: false }));
      }
    };

    fetchUser();

    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  return (
    <Layout>
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.22em] text-blue-600 dark:text-cyan-400">
              Personal Workspace
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-slate-900 dark:text-slate-100">
              Profile
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Manage your contact details and keep your student record up to date.
            </p>
          </div>
        </div>

        {status.isLoading ? (
          <div className="rounded-[1.75rem] border border-slate-200 bg-white/80 p-8 text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300">
            Loading your profile...
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[320px,1fr]">
            <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80">
              <div className="flex flex-col items-center text-center">
                <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-blue-500 via-cyan-400 to-violet-500 text-3xl font-semibold text-white shadow-lg shadow-blue-500/25">
                  {previewURL || userData?.imageURL ? (
                    <img
                      src={previewURL || userData?.imageURL}
                      alt="Profile preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (name || email || "U").charAt(0).toUpperCase()
                  )}
                </div>

                <h2 className="mt-5 text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {name || "Your Profile"}
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{email}</p>

                <label className="mt-6 inline-flex cursor-pointer items-center rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200 dark:hover:bg-slate-900">
                  Change Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>

                <p className="mt-4 text-xs leading-6 text-slate-500 dark:text-slate-400">
                  Avatar preview is local-only so the app stays free-tier friendly without Firebase
                  Storage.
                </p>
              </div>
            </div>

            <div className="rounded-[1.75rem] border border-white/70 bg-white/80 p-6 shadow-soft backdrop-blur dark:border-slate-800 dark:bg-slate-900/80 sm:p-8">
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Edit Details
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  Keep your profile information current for admins and attendance reports.
                </p>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Name
                  </span>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/10"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Phone
                  </span>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter your phone number"
                    className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/10"
                  />
                </label>

                <label className="block md:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Address
                  </span>
                  <input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Enter your address"
                    className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/10"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Education
                  </span>
                  <input
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                    placeholder="Enter your education"
                    className="w-full rounded-2xl border border-slate-200 bg-white/80 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:focus:border-cyan-400 dark:focus:ring-cyan-500/10"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Email
                  </span>
                  <input
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-500 outline-none dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400"
                    readOnly
                  />
                </label>

                <div className="md:col-span-2 flex flex-col gap-4 rounded-2xl bg-slate-50/90 p-5 dark:bg-slate-950/60 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-xl text-sm text-slate-600 dark:text-slate-400">
                    Your contact information is stored in Firestore, while avatar previews remain
                    local to this browser session.
                  </p>

                  <button
                    onClick={handleSave}
                    disabled={status.isSaving}
                    className="rounded-2xl bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300 dark:disabled:bg-cyan-800"
                  >
                    {status.isSaving ? "Saving..." : "Save Profile"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default Profile;
