import { useEffect, useState } from "react";
import { auth, db } from "../services/firebase";
import { doc, getDoc, collection, addDoc, query, where, getDocs } from "firebase/firestore";
import { signOut, onAuthStateChanged } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale
} from "chart.js";
import Navbar from "../components/Navbar";

ChartJS.register(BarElement, CategoryScale, LinearScale);

function Dashboard() {
  const [userData, setUserData] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const navigate = useNavigate();
  const [percentage, setPercentage] = useState(0);

  const chartData = {
  labels: attendance.map((item) => item.date),
  datasets: [
    {
      label: "Attendance",
      data: attendance.map(() => 1),
    },
  ],
};
  // 🔹 Fetch user + attendance
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        // 👉 Get user data
        const docRef = doc(db, "users", user.uid);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setUserData(docSnap.data());
        }

        // 👉 Get attendance history
        const q = query(
          collection(db, "attendance"),
          where("uid", "==", user.uid)
        );

        const querySnapshot = await getDocs(q);
        const data = querySnapshot.docs.map((doc) => doc.data());

        setAttendance(data);
        // 📊 Calculate percentage
const totalDays = 30; // assume 30 working days
const presentDays = data.length;

const percent = ((presentDays / totalDays) * 100).toFixed(2);
setPercentage(percent);
      }
    });

    return () => unsubscribe();
  }, []);

  // 🔹 Mark Attendance
  const handleAttendance = async () => {
  const user = auth.currentUser;

  if (!user) {
    alert("User not found");
    return;
  }

  const today = new Date().toLocaleDateString();

  try {
    // 🔍 Check if already marked today
    const q = query(
      collection(db, "attendance"),
      where("uid", "==", user.uid),
      where("date", "==", today)
    );

    const querySnapshot = await getDocs(q);

    if (!querySnapshot.empty) {
      alert("Attendance already marked today ❌");
      return;
    }

    // ✅ Mark attendance
    await addDoc(collection(db, "attendance"), {
      uid: user.uid,
      date: today,
      timestamp: new Date()
    });

    alert("Attendance Marked ✅");
    window.location.reload();

  } catch (error) {
    console.log(error);
    alert("Error marking attendance");
  }
};
  // 🔹 Logout
  const handleLogout = async () => {
    await signOut(auth);
    navigate("/");
  };

  return (
    <>
    <Navbar />

    <div className="min-h-screen bg-gray-100 flex flex-col items-center p-6">
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>
  <div style={styles.container}>
    <h1 style={styles.title}>Dashboard</h1>

    {userData ? (
      <div style={styles.card}>
        <p><strong>Email:</strong> {userData.email}</p>
      </div>
    ) : (
      <p>Loading...</p>
    )}

    <button style={styles.primaryBtn} onClick={handleAttendance}>
      Mark Attendance
    </button>
    <h1 className="text-3xl text-red-500">Tailwind Working</h1>
    <div style={styles.card}>
      <h3>Attendance History</h3>
      {attendance.length > 0 ? (
        attendance.map((item, index) => (
          <p key={index}>{item.date}</p>
        ))
      ) : (
        <p>No attendance yet</p>
      )}
    </div>

    <div style={styles.card}>
      <h3>Attendance Percentage</h3>
      <p>{percentage}%</p>

      {percentage < 75 ? (
        <p style={{ color: "red" }}>Low Attendance ⚠️</p>
      ) : (
        <p style={{ color: "green" }}>Good Attendance ✅</p>
      )}
    </div>

    <div style={styles.card}>
      <h3>Attendance Chart</h3>
      {attendance.length > 0 ? (
        <Bar data={chartData} />
      ) : (
        <p>No data for chart</p>
      )}
    </div>

    <button style={styles.logoutBtn} onClick={handleLogout}>
      Logout
    </button>
  </div>
  </div>
  </>
);
}

const styles = {
  container: {
    maxWidth: "500px",
    margin: "50px auto",
    textAlign: "center",
    fontFamily: "Arial",
  },
  title: {
    marginBottom: "20px",
  },
  card: {
    background: "#f5f5f5",
    padding: "15px",
    margin: "15px 0",
    borderRadius: "10px",
  },
  primaryBtn: {
    padding: "10px",
    backgroundColor: "#4CAF50",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    marginBottom: "15px",
  },
  logoutBtn: {
    padding: "10px",
    backgroundColor: "red",
    color: "white",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    marginTop: "20px",
  },
};

export default Dashboard;