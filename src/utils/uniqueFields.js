import { db } from "../services/firebase";
import { doc, runTransaction } from "firebase/firestore";

function normalizeIdentifier(value) {
  return value.trim().toLowerCase();
}

function normalizePhoneNumber(value) {
  return value.trim();
}

function getUniqueFieldConfig(fields) {
  return [
    {
      key: "regNo",
      collectionName: "regNumbers",
      normalize: normalizeIdentifier,
      value: fields.regNo,
      previousValue: fields.previousRegNo,
      errorMessage: "This registration number is already in use.",
    },
    {
      key: "staffId",
      collectionName: "staffIds",
      normalize: normalizeIdentifier,
      value: fields.staffId,
      previousValue: fields.previousStaffId,
      errorMessage: "This staff ID is already in use.",
    },
    {
      key: "phone",
      collectionName: "phoneNumbers",
      normalize: normalizePhoneNumber,
      value: fields.phone,
      previousValue: fields.previousPhone,
      errorMessage: "This phone number is already in use.",
    },
  ];
}

export async function saveUserWithUniqueFields({
  uid,
  userData,
  regNo,
  staffId,
  phone,
  previousRegNo,
  previousStaffId,
  previousPhone,
}) {
  const uniqueFields = getUniqueFieldConfig({
    regNo,
    staffId,
    phone,
    previousRegNo,
    previousStaffId,
    previousPhone,
  });

  await runTransaction(db, async (transaction) => {
    const userRef = doc(db, "users", uid);
    const uniqueOperations = [];

    for (const field of uniqueFields) {
      const nextValue = field.value ? field.normalize(field.value) : "";
      const currentValue = field.previousValue ? field.normalize(field.previousValue) : "";

      if (!nextValue) {
        if (currentValue) {
          uniqueOperations.push({
            type: "delete",
            ref: doc(db, field.collectionName, currentValue),
          });
        }
        continue;
      }

      const uniqueRef = doc(db, field.collectionName, nextValue);
      const uniqueSnapshot = await transaction.get(uniqueRef);

      if (uniqueSnapshot.exists() && uniqueSnapshot.data().uid !== uid) {
        throw new Error(field.errorMessage);
      }

      uniqueOperations.push({
        type: "set",
        ref: uniqueRef,
        data: {
          uid,
          value: field.value.trim(),
        },
      });

      if (currentValue && currentValue !== nextValue) {
        uniqueOperations.push({
          type: "delete",
          ref: doc(db, field.collectionName, currentValue),
        });
      }
    }

    transaction.set(userRef, userData, { merge: true });

    for (const operation of uniqueOperations) {
      if (operation.type === "set") {
        transaction.set(operation.ref, operation.data);
      }

      if (operation.type === "delete") {
        transaction.delete(operation.ref);
      }
    }
  });
}
