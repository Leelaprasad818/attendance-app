import { useState } from "react";
import { createUserWithEmailAndPassword, deleteUser } from "firebase/auth";
import { auth } from "../services/firebase";
import { serverTimestamp } from "firebase/firestore";
import { Link, useNavigate } from "react-router-dom";
import { saveUserWithUniqueFields } from "../utils/uniqueFields";

function Signup() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("");
  const [regNo, setRegNo] = useState("");
  const [staffId, setStaffId] = useState("");
  const [section, setSection] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSignup = async () => {
    const trimmedEmail = email.trim();
    const trimmedRegNo = regNo.trim();
    const trimmedStaffId = staffId.trim();
    const trimmedSection = section.trim();

    if (!trimmedEmail || !password.trim()) {
      setErrorMessage("Email and password are required.");
      return;
    }

    if (!role) {
      setErrorMessage("Please select a role before signing up.");
      return;
    }

    if (!trimmedSection) {
      setErrorMessage("Section is required.");
      return;
    }

    if (role === "student" && !trimmedRegNo) {
      setErrorMessage("Registration number is required for students.");
      return;
    }

    if (role === "staff" && !trimmedStaffId) {
      setErrorMessage("Staff ID is required for staff accounts.");
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);
    let createdUser = null;

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        trimmedEmail,
        password
      );

      const user = userCredential.user;
      createdUser = user;
      const userData = {
        uid: user.uid,
        email: user.email,
        role,
        section: trimmedSection,
        createdAt: serverTimestamp(),
      };

      if (role === "student") {
        userData.regNo = trimmedRegNo;
      }

      if (role === "staff") {
        userData.staffId = trimmedStaffId;
      }

      await saveUserWithUniqueFields({
        uid: user.uid,
        userData,
        regNo: role === "student" ? trimmedRegNo : "",
        staffId: role === "staff" ? trimmedStaffId : "",
      });

      navigate(role === "student" ? "/student-profile" : "/staff-profile");
    } catch (error) {
      console.error(error);

      if (createdUser) {
        try {
          await deleteUser(createdUser);
        } catch (deleteError) {
          console.error("Error rolling back auth user", deleteError);
        }
      }

      setErrorMessage(error.message || "Unable to create your account right now.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h2 className="text-3xl font-bold text-slate-900">Create Account</h2>
        <p className="mt-2 text-sm text-slate-600">
          Join the attendance app and complete your profile after signup.
        </p>

        <div className="mt-6 space-y-4">
          {errorMessage ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMessage}
            </div>
          ) : null}

          <input
            type="email"
            placeholder="Enter Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <input
            type="password"
            placeholder="Enter Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <select
            value={role}
            onChange={(e) => {
              const nextRole = e.target.value;
              setRole(nextRole);
              setErrorMessage("");

              if (nextRole === "student") {
                setStaffId("");
              }

              if (nextRole === "staff") {
                setRegNo("");
              }
            }}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Select Role</option>
            <option value="student">Student</option>
            <option value="staff">Staff</option>
          </select>

          {role === "student" ? (
            <input
              type="text"
              placeholder="Enter Registration Number"
              value={regNo}
              onChange={(e) => setRegNo(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          ) : null}

          {role === "staff" ? (
            <input
              type="text"
              placeholder="Enter Staff ID"
              value={staffId}
              onChange={(e) => setStaffId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          ) : null}

          <input
            type="text"
            placeholder="Enter Section"
            value={section}
            onChange={(e) => setSection(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <button
            onClick={handleSignup}
            disabled={isSubmitting}
            className="w-full rounded-lg bg-blue-600 px-4 py-3 font-medium text-white transition hover:bg-blue-700"
          >
            {isSubmitting ? "Creating Account..." : "Signup"}
          </button>
        </div>

        <p className="mt-6 text-sm text-slate-600">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-blue-600 hover:text-blue-700">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Signup;
