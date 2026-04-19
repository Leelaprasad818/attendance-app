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
      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-md sm:p-8">
        <div className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Profile</h1>
            <p className="mt-2 text-sm text-slate-600">
              Manage your contact details and keep your student record up to date.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-slate-100">
              {previewURL ? (
                <img
                  src={previewURL}
                  alt="Profile preview"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-2xl font-semibold text-slate-500">
                  {(name || email || "U").charAt(0).toUpperCase()}
                </span>
              )}
            </div>

            <label className="cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:bg-slate-50">
              Choose Photo
              <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
            </label>
          </div>
        </div>

        {status.isLoading ? (
          <p className="text-slate-600">Loading your profile...</p>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Name</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Phone</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter your phone number"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <label className="block md:col-span-2">
              <span className="mb-2 block text-sm font-medium text-slate-700">Address</span>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter your address"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Education</span>
              <input
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                placeholder="Enter your education"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Email</span>
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-slate-600 outline-none"
                readOnly
              />
            </label>

            <div className="md:col-span-2 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-4">
              <p className="text-sm text-slate-600">
                Photo preview stays local to this browser session to keep the app free-tier friendly.
              </p>

              <button
                onClick={handleSave}
                disabled={status.isSaving}
                className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
              >
                {status.isSaving ? "Saving..." : "Save Profile"}
              </button>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}

export default Profile;
