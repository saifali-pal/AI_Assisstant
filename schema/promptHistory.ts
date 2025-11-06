import { db } from "../lib/firebase";
import {
  addDoc,
  collection,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  limit,
  Timestamp,
} from "firebase/firestore";

export type PromptEntry = {
  id?: string;
  text: string;
  response: string;
  createdAt: Timestamp;
};

const promptsCol = collection(db, "prompts");

export async function addPrompt(text: string, response: string) {
  return addDoc(promptsCol, {
    text,
    response,
    createdAt: serverTimestamp(),
  });
}

export function subscribePromptHistory(
  callback: (entries: PromptEntry[]) => void,
  opts: { max?: number } = {}
) {
  const q = query(
    promptsCol,
    orderBy("createdAt", "desc"),
    limit(opts.max ?? 25)
  );

  const unsubscribe = onSnapshot(q, (snapshot) => {
    const items: PromptEntry[] = snapshot.docs.map((doc) => {
      const data = doc.data() as Omit<PromptEntry, "id">;
      return { id: doc.id, ...data };
    });
    callback(items);
  });

  return unsubscribe;
}
