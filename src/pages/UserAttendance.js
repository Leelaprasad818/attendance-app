import { useEffect, useState } from "react";
import { db } from "../services/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { useParams } from "react-router-dom";

function UserAttendance() {
  const { uid } = useParams();
  const [attendance, setAttendance] = useState([]);

  useEffect(() => {
    const fetchAttendance = async () => {
      const q = query(
        collection(db, "attendance"),
        where("uid", "==", uid)
      );

      const querySnapshot = await getDocs(q);
      const data = querySnapshot.docs.map(doc => doc.data());

      setAttendance(data);
    };

    fetchAttendance();
  }, [uid]);

  return (
    <div style={{ textAlign: "center", marginTop: "50px" }}>
      <h1>User Attendance</h1>

      {attendance.length > 0 ? (
        attendance.map((item, index) => (
          <p key={index}>{item.date}</p>
        ))
      ) : (
        <p>No attendance found</p>
      )}
    </div>
  );
}

export default UserAttendance;