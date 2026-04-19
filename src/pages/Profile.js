import { useEffect, useState } from "react";
import { auth, db } from "../services/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import Layout from "../components/Layout";

function Profile() {
  const [userData, setUserData] = useState({});
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [education, setEducation] = useState("");
  const [imageURL, setImageURL] = useState("");

  // ✅ Image Preview (NO STORAGE)
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const previewURL = URL.createObjectURL(file);
      setImageURL(previewURL);
    }
  };

  // ✅ Save Profile
  const handleSave = async () => {
    const user = auth.currentUser;

    if (!user) {
      alert("User not logged in");
      return;
    }

    try {
      const docRef = doc(db, "users", user.uid);

      await updateDoc(docRef, {
        name,
        phone,
        address,
        education,
        imageURL,
      });

      alert("Profile Updated ✅");
    } catch (error) {
      console.log(error);
      alert("Error updating profile");
    }
  };

  // ✅ Fetch Data
  useEffect(() => {
    const fetchUser = async () => {
      const user = auth.currentUser;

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
          setImageURL(data.imageURL || "");
        }
      }
    };

    fetchUser();
  }, []);

  return (
    <Layout>
      <div className="bg-white shadow-md rounded-lg p-6">
        <h1 className="text-2xl font-bold mb-4">Profile</h1>

        {imageURL && (
          <img
            src={imageURL}
            alt="Profile"
            className="w-24 h-24 rounded-full mb-4"
          />
        )}

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          className="border p-2 w-full mb-4"
        />

        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone"
          className="border p-2 w-full mb-4"
        />

        <input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Address"
          className="border p-2 w-full mb-4"
        />

        <input
          value={education}
          onChange={(e) => setEducation(e.target.value)}
          placeholder="Education"
          className="border p-2 w-full mb-4"
        />

        <input
          type="file"
          onChange={handleImageChange}
          className="mb-4"
        />

        <p className="mb-4">
          <strong>Email:</strong> {userData.email}
        </p>

        <button
          onClick={handleSave}
          className="bg-blue-500 text-white px-4 py-2 rounded"
        >
          Save Profile
        </button>
      </div>
    </Layout>
  );
}

export default Profile;