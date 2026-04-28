import { collection, doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { db } from "../services/firebase";

const SECTIONS = ["CSE-A", "CSE-B"];
const STUDENTS_PER_SECTION = 15;
const SUBJECTS = [
  { id: "dbms", name: "DBMS" },
  { id: "os", name: "Operating Systems" },
];
const HOURS = ["1", "2"];
const FIRST_NAMES = [
  "Aarav",
  "Ananya",
  "Karthik",
  "Diya",
  "Rahul",
  "Meera",
  "Vikram",
  "Sneha",
  "Arjun",
  "Nisha",
  "Pranav",
  "Ishita",
  "Rohan",
  "Keerthi",
  "Varun",
];
const LAST_NAMES = [
  "Reddy",
  "Sharma",
  "Patel",
  "Rao",
  "Nair",
  "Iyer",
  "Verma",
  "Gupta",
  "Kumar",
  "Menon",
];
const BATCH_LIMIT = 400;

function createSeededRandom(seedText) {
  let hash = 2166136261;

  for (let index = 0; index < seedText.length; index += 1) {
    hash ^= seedText.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return () => {
    hash += 0x6d2b79f5;
    let nextValue = Math.imul(hash ^ (hash >>> 15), 1 | hash);
    nextValue ^= nextValue + Math.imul(nextValue ^ (nextValue >>> 7), 61 | nextValue);
    return ((nextValue ^ (nextValue >>> 14)) >>> 0) / 4294967296;
  };
}

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getLastThirtyDays() {
  const days = [];
  const today = new Date();

  for (let offset = 29; offset >= 0; offset -= 1) {
    const currentDate = new Date(today);
    currentDate.setDate(today.getDate() - offset);
    days.push(formatLocalDate(currentDate));
  }

  return days;
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function getGrade(marks) {
  if (marks >= 90) {
    return "A";
  }

  if (marks >= 80) {
    return "B";
  }

  if (marks >= 70) {
    return "C";
  }

  if (marks >= 50) {
    return "D";
  }

  return "F";
}

function buildStudents() {
  const students = [];

  SECTIONS.forEach((section, sectionIndex) => {
    const sectionCode = section.toLowerCase().replace(/[^a-z0-9]+/g, "");

    for (let studentNumber = 1; studentNumber <= STUDENTS_PER_SECTION; studentNumber += 1) {
      const paddedNumber = String(studentNumber).padStart(2, "0");
      const id = `sample_${sectionCode}_${paddedNumber}`;
      const regNo = `24${sectionCode.toUpperCase()}${String(studentNumber).padStart(3, "0")}`;
      const firstName = FIRST_NAMES[(sectionIndex * STUDENTS_PER_SECTION + studentNumber - 1) % FIRST_NAMES.length];
      const lastName = LAST_NAMES[(studentNumber + sectionIndex * 2) % LAST_NAMES.length];

      students.push({
        id,
        uid: id,
        name: `${firstName} ${lastName}`,
        role: "student",
        regNo,
        section,
      });
    }
  });

  return students;
}

async function commitBatches(operations) {
  let batch = writeBatch(db);
  let pendingWrites = 0;

  for (const operation of operations) {
    batch.set(operation.ref, operation.data);
    pendingWrites += 1;

    if (pendingWrites >= BATCH_LIMIT) {
      await batch.commit();
      batch = writeBatch(db);
      pendingWrites = 0;
    }
  }

  if (pendingWrites > 0) {
    await batch.commit();
  }
}

function buildUserOperations(students) {
  return students.map((student) => ({
    ref: doc(collection(db, "users"), student.id),
    data: {
      uid: student.uid,
      name: student.name,
      role: student.role,
      regNo: student.regNo,
      section: student.section,
      seedTag: "sample-data-v2",
      createdAt: serverTimestamp(),
    },
  }));
}

function buildAttendanceOperations(students, markedBy) {
  const lastThirtyDays = getLastThirtyDays();
  const operations = [];

  students.forEach((student) => {
    SUBJECTS.forEach((subject) => {
      lastThirtyDays.forEach((dateText, dayIndex) => {
        const hour = HOURS[dayIndex % HOURS.length];
        const randomStatus = createSeededRandom(`${student.id}_${subject.id}_${dateText}_${hour}`);
        const status = randomStatus() > 0.2 ? "present" : "absent";
        const attendanceId = `${student.id}_${subject.id}_${dateText}_${hour}`;

        operations.push({
          ref: doc(collection(db, "attendance"), attendanceId),
          data: {
            studentId: student.id,
            subjectId: subject.id,
            subjectName: subject.name,
            date: dateText,
            hour,
            status,
            markedBy,
            section: student.section,
            seedTag: "sample-data-v2",
            timestamp: serverTimestamp(),
          },
        });
      });
    });
  });

  return operations;
}

function buildMarksOperations(students) {
  const operations = [];

  students.forEach((student) => {
    SUBJECTS.forEach((subject) => {
      const randomMarks = createSeededRandom(`${student.id}_${subject.id}_marks`);
      const marks = clamp(40 + Math.round(randomMarks() * 60), 40, 100);
      const marksId = `${student.id}_${subject.id}`;

      operations.push({
        ref: doc(collection(db, "marks"), marksId),
        data: {
          studentId: student.id,
          studentName: student.name,
          regNo: student.regNo,
          section: student.section,
          subjectId: subject.id,
          subjectName: subject.name,
          marks,
          grade: getGrade(marks),
          seedTag: "sample-data-v2",
          timestamp: serverTimestamp(),
        },
      });
    });
  });

  return operations;
}

export function getSampleSeedSummary() {
  const students = buildStudents();

  return {
    sections: SECTIONS.length,
    students: students.length,
    attendance: students.length * SUBJECTS.length * 30,
    marks: students.length * SUBJECTS.length,
  };
}

export async function generateSampleData({ markedBy }) {
  const students = buildStudents();
  const userOperations = buildUserOperations(students);
  const attendanceOperations = buildAttendanceOperations(students, markedBy);
  const marksOperations = buildMarksOperations(students);

  await commitBatches(userOperations);
  await commitBatches(attendanceOperations);
  await commitBatches(marksOperations);

  return {
    users: userOperations.length,
    attendance: attendanceOperations.length,
    marks: marksOperations.length,
  };
}
