import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import { addConversationMessage, createProjectConversation, listOwnedFiles, listOwnedProjects, normalizeProjectPath, readOwnedFile, requireOwnedProject, writeOwnedFile } from "./projectDb";
import { checkCodingPolicy } from "./codingPolicy";
import { invokeAutomaticCodingLLM } from "./codingProvider";

const projectIdInput = z.number().int().positive();
const toProcedureError = (error: unknown): never => {
  const message = error instanceof Error ? error.message : "Request failed";
  if (message === "Project not found" || message === "File not found" || message === "Conversation not found") throw new TRPCError({ code: "NOT_FOUND", message });
  if (message === "Invalid project file path") throw new TRPCError({ code: "BAD_REQUEST", message });
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Unable to complete the request." });
};

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  coding: router({
    chat: protectedProcedure.input(z.object({ prompt: z.string(), conversationId: z.number().int().positive().optional() })).mutation(async ({ ctx, input }) => {
      const policy = checkCodingPolicy(input.prompt);
      if (!policy.allowed) throw new TRPCError({ code: "BAD_REQUEST", message: policy.reason });
      try {
        if (input.conversationId) await addConversationMessage(ctx.user.id, input.conversationId, "user", input.prompt);
        const answer = await invokeAutomaticCodingLLM([{ role: "user", content: input.prompt }]);
        if (input.conversationId) await addConversationMessage(ctx.user.id, input.conversationId, "assistant", answer);
        return { answer };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        throw new TRPCError({ code: "SERVICE_UNAVAILABLE", message: error instanceof Error ? error.message : "Coding provider unavailable." });
      }
    }),
  }),
  projects: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      try { return await listOwnedProjects(ctx.user.id); } catch (error) { return toProcedureError(error); }
    }),
    create: protectedProcedure.input(z.object({ name: z.string().trim().min(1).max(160), description: z.string().max(10_000).optional() })).mutation(async ({ ctx, input }) => {
      try {
        const { getDb } = await import("./db");
        const { projects } = await import("../drizzle/schema");
        const db = await getDb();
        if (!db) throw new Error("Database is not available");
        const result = await db.insert(projects).values({ userId: ctx.user.id, name: input.name, description: input.description });
        const id = Number((result as unknown as { insertId: number }).insertId);
        const rows = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
        return rows[0] ?? { id, name: input.name, description: input.description ?? null };
      } catch (error) { return toProcedureError(error); }
    }),
    files: router({
      list: protectedProcedure.input(z.object({ projectId: projectIdInput })).query(async ({ ctx, input }) => {
        try { return await listOwnedFiles(ctx.user.id, input.projectId); } catch (error) { return toProcedureError(error); }
      }),
      read: protectedProcedure.input(z.object({ projectId: projectIdInput, path: z.string() })).query(async ({ ctx, input }) => {
        try { return await readOwnedFile(ctx.user.id, input.projectId, input.path); } catch (error) { return toProcedureError(error); }
      }),
      write: protectedProcedure.input(z.object({ projectId: projectIdInput, path: z.string(), content: z.string().max(1_000_000) })).mutation(async ({ ctx, input }) => {
        try { return await writeOwnedFile(ctx.user.id, input.projectId, input.path, input.content); } catch (error) { return toProcedureError(error); }
      }),
    }),
    conversations: router({
      create: protectedProcedure.input(z.object({ projectId: projectIdInput, title: z.string().max(200).optional() })).mutation(async ({ ctx, input }) => {
        try { return await createProjectConversation(ctx.user.id, input.projectId, input.title); } catch (error) { return toProcedureError(error); }
      }),
    }),
    run: router({
      approve: protectedProcedure.input(z.object({ projectId: projectIdInput })).mutation(async ({ ctx, input }) => {
        try { await requireOwnedProject(ctx.user.id, input.projectId); return { status: "pending" as const, message: "Run approval is not connected to an execution backend." }; } catch (error) { return toProcedureError(error); }
      }),
      status: protectedProcedure.input(z.object({ projectId: projectIdInput })).query(async ({ ctx, input }) => {
        try { await requireOwnedProject(ctx.user.id, input.projectId); return { status: "not_started" as const }; } catch (error) { return toProcedureError(error); }
      }),
    }),
  }),
});

export type AppRouter = typeof appRouter;

// Keep the path validator imported in this module's public server surface for callers that need identical semantics.
export { normalizeProjectPath };
