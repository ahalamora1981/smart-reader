import { getDB } from './db';
import type { Conversation } from '../../types/models';

export async function listConversations(docId: string): Promise<Conversation[]> {
  const db = await getDB();
  const items = await db.getAllFromIndex('conversations', 'docId', docId);
  return items.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getConversation(id: string): Promise<Conversation | undefined> {
  const db = await getDB();
  return db.get('conversations', id);
}

export async function putConversation(conversation: Conversation): Promise<void> {
  const db = await getDB();
  await db.put('conversations', conversation);
}

export async function deleteConversation(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('conversations', id);
}
