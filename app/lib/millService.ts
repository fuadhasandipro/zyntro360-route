import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where 
} from "firebase/firestore";
import { db } from "./firebase";
import { RiceMill } from "../data/mills";

const COLLECTION_NAME = "mills";

export const millService = {
  // Get all mills
  async getAllMills(): Promise<RiceMill[]> {
    const querySnapshot = await getDocs(collection(db, COLLECTION_NAME));
    return querySnapshot.docs.map(doc => ({
      ...doc.data(),
      id: doc.id
    } as RiceMill));
  },

  // Add a new mill with duplicate check
  async addMill(mill: Omit<RiceMill, "id">): Promise<string> {
    // Check for duplicates using plusCode if available
    if (mill.plusCode) {
      const q = query(collection(db, COLLECTION_NAME), where("plusCode", "==", mill.plusCode));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        throw new Error("এই মিলটি ইতিমধ্যেই ডাটাবেসে রয়েছে (Same Plus Code)");
      }
    }

    const docRef = await addDoc(collection(db, COLLECTION_NAME), mill);
    return docRef.id;
  },

  // Update a mill
  async updateMill(id: string, mill: Partial<RiceMill>): Promise<void> {
    const docRef = doc(db, COLLECTION_NAME, id);
    await updateDoc(docRef, mill);
  },

  // Toggle visited state
  async toggleVisited(id: string, isVisited: boolean): Promise<void> {
    const docRef = doc(db, COLLECTION_NAME, id);
    await updateDoc(docRef, { isVisited });
  },

  // Delete a mill
  async deleteMill(id: string): Promise<void> {
    const docRef = doc(db, COLLECTION_NAME, id);
    await deleteDoc(docRef);
  }
};
