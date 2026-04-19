import { useState } from "react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth, db } from "../services/firebase";
import { doc, setDoc } from "firebase/firestore";
import { useNavigate } from "react-router-dom";

function Signup() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();

  const handleSignup = async () => {
    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        password
      );

      const user = userCredential.user;

      // ✅ Store in Firestore
      await setDoc(doc(db, "users", user.uid), {
  email: user.email,
  uid: user.uid,
  role: "student",  
  createdAt: new Date()
});

      alert("Signup Successful 🎉");
      navigate("/profile");
    } catch (error) {
      console.log(error);
      alert(error.message);
    }
  };

  return (
    <div style={styles.container}>
      <h2>Signup</h2>

      <input
        type="email"
        placeholder="Enter Email"
        onChange={(e) => setEmail(e.target.value)}
        style={styles.input}
      />

      <input
        type="password"
        placeholder="Enter Password"
        onChange={(e) => setPassword(e.target.value)}
        style={styles.input}
      />

      <button onClick={handleSignup} style={styles.button}>
        Signup
      </button>
    </div>
  );
}

const styles = {
  container: {
    width: "300px",
    margin: "100px auto",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    textAlign: "center",
  },
  input: {
    padding: "10px",
  },
  button: {
    padding: "10px",
    backgroundColor: "purple",
    color: "white",
    border: "none",
  },
};

export default Signup;