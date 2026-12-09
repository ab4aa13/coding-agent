import { and, asc, eq } from "drizzle-orm";
import { getDb } from "./db";
import { conversations, messages, projectFiles, projects } from "../drizzle/schema";

export function normalizeProjectPath(input: string): string {
  const path = input.trim().replaceAll("\\", "/");
  if (!path || path.startsWith("/") || path.includes("\0")) throw new Error("Invalid project file path");
  const parts = path.split("/");
  if (parts.some(part => !part || part === "." || part === "..")) throw new Error("Invalid project file path");
  return parts.join("/");
}

export async function requireOwnedProject(userId: number, projectId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const rows = await db.select().from(projects).where(and(eq(projects.id, projectId), eq(projects.userId, userId))).limit(1);
  if (!rows[0]) throw new Error("Project not found");
  return rows[0];
}

export async function listOwnedProjects(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db.select().from(projects).where(eq(projects.userId, userId)).orderBy(asc(projects.updatedAt));
}

export async function listOwnedFiles(userId: number, projectId: number) {
  await requireOwnedProject(userId, projectId);
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db.select({ id: projectFiles.id, path: projectFiles.path, updatedAt: projectFiles.updatedAt }).from(projectFiles).where(eq(projectFiles.projectId, projectId)).orderBy(asc(projectFiles.path));
}

export async function readOwnedFile(userId: number, projectId: number, inputPath: string) {
  const path = normalizeProjectPath(inputPath);
  await requireOwnedProject(userId, projectId);
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const rows = await db.select().from(projectFiles).where(and(eq(projectFiles.projectId, projectId), eq(projectFiles.path, path))).limit(1);
  if (!rows[0]) throw new Error("File not found");
  return rows[0];
}

export async function writeOwnedFile(userId: number, projectId: number, inputPath: string, content: string) {
  const path = normalizeProjectPath(inputPath);
  await requireOwnedProject(userId, projectId);
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const existing = await db.select({ id: projectFiles.id }).from(projectFiles).where(and(eq(projectFiles.projectId, projectId), eq(projectFiles.path, path))).limit(1);
  if (existing[0]) {
    await db.update(projectFiles).set({ content }).where(eq(projectFiles.id, existing[0].id));
    return readOwnedFile(userId, projectId, path);
  }
  await db.insert(projectFiles).values({ projectId, path, content });
  return readOwnedFile(userId, projectId, path);
}

export async function createProjectConversation(userId: number, projectId: number, title?: string) {
  await requireOwnedProject(userId, projectId);
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const result = await db.insert(conversations).values({ userId, projectId, title });
  const id = Number((result as unknown as { insertId: number }).insertId);
  const rows = await db.select().from(conversations).where(eq(conversations.id, id)).limit(1);
  return rows[0];
}

export async function addConversationMessage(userId: number, conversationId: number, role: "user" | "assistant" | "system", content: string) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const owned = await db.select({ id: conversations.id }).from(conversations).where(and(eq(conversations.id, conversationId), eq(conversations.userId, userId))).limit(1);
  if (!owned[0]) throw new Error("Conversation not found");
  await db.insert(messages).values({ conversationId, role, content });
}
