import {
  AlertCircle,
  ArrowUp,
  Check,
  ChevronDown,
  Circle,
  Cloud,
  Code2,
  Command,
  FileCode2,
  Folder,
  FolderOpen,
  GitBranch,
  Languages,
  MessageSquare,
  MoreHorizontal,
  PanelLeft,
  Play,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { TRPCClientError } from "@trpc/client";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

type Language = "en" | "ku" | "ar";
type WorkspaceTab = "projects" | "editor" | "chat";
type ExecutionStatus = "not_started" | "pending" | "running" | "completed" | "failed";
type ChatMessage = { role: "user" | "assistant" | "error"; content: string };

type Copy = {
  appName: string; project: string; projects: string; editor: string; chat: string; automatic: string; ready: string; files: string;
  askPlaceholder: string; send: string; run: string; approvalTitle: string; approvalBody: string; approve: string; cancel: string;
  quotaTitle: string; quotaBody: string; retry: string; emptyTitle: string; emptyBody: string; newProject: string; language: string;
  saved: string; routeHelp: string; signIn: string; signInBody: string; loading: string; loadError: string; noProjects: string;
  noFiles: string; selectFile: string; save: string; saving: string; pending: string; notStarted: string; noExecution: string;
  codingOnly: string; chatError: string;
};

const copy: Record<Language, Copy> = {
  en: {
    appName: "AI-Agent", project: "Projects", projects: "Projects", editor: "Editor", chat: "Chat", automatic: "Automatic coding route", ready: "Ready", files: "Files",
    askPlaceholder: "Ask for a code change…", send: "Send", run: "Run with approval", approvalTitle: "Approval required", approvalBody: "Approve a run for this project? The backend will report whether execution is connected.", approve: "Approve & run", cancel: "Not now",
    quotaTitle: "Route temporarily limited", quotaBody: "The automatic route is recovering. Your draft is safe; try again in a moment.", retry: "Try again", emptyTitle: "A quiet place to start", emptyBody: "Create a project or connect a workspace to begin coding with your agent.", newProject: "New project", language: "Language", saved: "Saved", routeHelp: "Provider is selected automatically",
    signIn: "Sign in to start coding", signInBody: "Your projects and files are private to your account.", loading: "Loading…", loadError: "Unable to load this workspace.", noProjects: "No projects yet.", noFiles: "No files in this project.", selectFile: "Select a file to edit.", save: "Save", saving: "Saving…", pending: "Approval pending", notStarted: "Not started", noExecution: "Execution is not connected yet.", codingOnly: "Please ask for a coding change, explanation, debug pass, or review.", chatError: "The coding request could not be completed. Your draft is still here.",
  },
  ku: {
    appName: "AI-Agent", project: "پڕۆژەکان", projects: "پڕۆژەکان", editor: "دەستکاریکەر", chat: "گفتوگۆ", automatic: "ڕێڕەوی ئۆتۆماتیکی کۆد", ready: "ئامادەیە", files: "فایلەکان",
    askPlaceholder: "داوای گۆڕانکارییەکی کۆد بکە…", send: "بنێرە", run: "جێبەجێکردن بە ڕەزامەندی", approvalTitle: "ڕەزامەندی پێویستە", approvalBody: "ڕەزامەندی جێبەجێکردنی ئەم پڕۆژەیە بدە؟ پشتڕاستکردنەوەکە لەلایەن پشتەوە دەردەکەوێت.", approve: "ڕەزامەندی بدە و جێبەجێ بکە", cancel: "ئێستا نا",
    quotaTitle: "ڕێڕەوەکە کاتی سنووردارە", quotaBody: "ڕێڕەوی ئۆتۆماتیک چاک دەبێتەوە. نووسینەکەت پارێزراوە؛ کەمێک دواتر هەوڵ بدەوە.", retry: "دووبارە هەوڵ بدەوە", emptyTitle: "شوێنێکی بێدەنگ بۆ دەستپێکردن", emptyBody: "پڕۆژەیەک دروست بکە بۆ دەستپێکردنی کۆدکردن.", newProject: "پڕۆژەی نوێ", language: "زمان", saved: "پاشەکەوت کرا", routeHelp: "دابینکەر بە شێوەی ئۆتۆماتیکی هەڵدەبژێردرێت",
    signIn: "بچۆ ژوورەوە بۆ دەستپێکردنی کۆد", signInBody: "پڕۆژە و فایلەکانت تایبەتن بۆ هەژمارەکەت.", loading: "بارکردن…", loadError: "نەتوانرا شوێنی کار باربکرێت.", noProjects: "هێشتا پڕۆژە نییە.", noFiles: "لەم پڕۆژەیەدا فایل نییە.", selectFile: "فایلێک هەڵبژێرە بۆ دەستکاریکردن.", save: "پاشەکەوتکردن", saving: "پاشەکەوتکردن…", pending: "چاوەڕوانی ڕەزامەندی", notStarted: "هێشتا دەستپێنەکراوە", noExecution: "جێبەجێکردن هێشتا پەیوەست نییە.", codingOnly: "تکایە داوای گۆڕانکاری، ڕوونکردنەوە، چاککردنەوە یان پێداچوونەوەی کۆد بکە.", chatError: "داواکارییەکە تەواو نەبوو. نووسینەکەت هەر ماوەتەوە.",
  },
  ar: {
    appName: "AI-Agent", project: "المشاريع", projects: "المشاريع", editor: "المحرر", chat: "المحادثة", automatic: "مسار البرمجة التلقائي", ready: "جاهز", files: "الملفات",
    askPlaceholder: "اطلب تغييراً في الكود…", send: "إرسال", run: "تشغيل بعد الموافقة", approvalTitle: "الموافقة مطلوبة", approvalBody: "هل توافق على تشغيل هذا المشروع؟ سيعرض الخادم ما إذا كان التنفيذ متصلاً.", approve: "موافقة وتشغيل", cancel: "ليس الآن",
    quotaTitle: "المسار محدود مؤقتاً", quotaBody: "المسار التلقائي يتعافى. مسودتك آمنة؛ حاول مرة أخرى بعد قليل.", retry: "حاول مجدداً", emptyTitle: "مساحة هادئة للبدء", emptyBody: "أنشئ مشروعاً لبدء البرمجة مع وكيلك.", newProject: "مشروع جديد", language: "اللغة", saved: "تم الحفظ", routeHelp: "يتم اختيار المزوّد تلقائياً",
    signIn: "سجّل الدخول لبدء البرمجة", signInBody: "مشاريعك وملفاتك خاصة بحسابك.", loading: "جارٍ التحميل…", loadError: "تعذر تحميل مساحة العمل.", noProjects: "لا توجد مشاريع بعد.", noFiles: "لا توجد ملفات في هذا المشروع.", selectFile: "اختر ملفاً لتحريره.", save: "حفظ", saving: "جارٍ الحفظ…", pending: "الموافقة قيد الانتظار", notStarted: "لم يبدأ", noExecution: "التنفيذ غير متصل بعد.", codingOnly: "يرجى طلب تغيير أو شرح أو تصحيح أو مراجعة للكود.", chatError: "تعذر إكمال طلب البرمجة. ما زالت مسودتك هنا.",
  },
};

function IconButton({ label, children, onClick }: { label: string; children: React.ReactNode; onClick?: () => void }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className="icon-button">{children}</button>;
}

function safeError(error: unknown, fallback: string) {
  return error instanceof TRPCClientError ? error.message : fallback;
}

function isCodingRequest(prompt: string) {
  return /\b(code|coding|debug|bug|fix|refactor|review|typescript|javascript|react|css|html|function|component|api|test|file|implement|explain)\b/i.test(prompt);
}

function Home() {
  const [language, setLanguage] = useState<Language>("en");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("editor");
  const [isDark, setIsDark] = useState(false);
  const [message, setMessage] = useState("");
  const [showQuota, setShowQuota] = useState(false);
  const [showApproval, setShowApproval] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [selectedPath, setSelectedPath] = useState<string | null>(null);
  const [draftContent, setDraftContent] = useState("");
  const [isDirty, setIsDirty] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatError, setChatError] = useState("");
  const [executionStatus, setExecutionStatus] = useState<ExecutionStatus>("not_started");
  const t = copy[language];
  const isRtl = language !== "en";
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const projectsQuery = trpc.projects.list.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const projects = projectsQuery.data ?? [];
  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? projects[0];
  const filesQuery = trpc.projects.files.list.useQuery({ projectId: selectedProject?.id ?? 0 }, { enabled: isAuthenticated && Boolean(selectedProject), retry: false });
  const files = filesQuery.data ?? [];
  const selectedFile = files.find((file) => file.path === selectedPath) ?? files[0];
  const fileQuery = trpc.projects.files.read.useQuery({ projectId: selectedProject?.id ?? 0, path: selectedFile?.path ?? "" }, { enabled: isAuthenticated && Boolean(selectedProject && selectedFile), retry: false });
  const utils = trpc.useUtils();
  const createProject = trpc.projects.create.useMutation({ onSuccess: async (project) => { await utils.projects.list.invalidate(); setSelectedProjectId(project.id); } });
  const writeFile = trpc.projects.files.write.useMutation({ onSuccess: () => { setIsDirty(false); void utils.projects.files.list.invalidate({ projectId: selectedProject?.id }); } });
  const createConversation = trpc.projects.conversations.create.useMutation();
  const codingChat = trpc.coding.chat.useMutation();
  const approveRun = trpc.projects.run.approve.useMutation();
  const runStatus = trpc.projects.run.status.useQuery({ projectId: selectedProject?.id ?? 0 }, { enabled: isAuthenticated && Boolean(selectedProject), retry: false, refetchInterval: 5000 });

  useEffect(() => { document.documentElement.lang = language; document.documentElement.dir = isRtl ? "rtl" : "ltr"; document.documentElement.classList.toggle("dark", isDark); }, [isDark, isRtl, language]);
  useEffect(() => { if (!selectedProjectId && projects[0]) setSelectedProjectId(projects[0].id); }, [projects, selectedProjectId]);
  useEffect(() => { if (selectedFile?.path && selectedFile.path !== selectedPath) setSelectedPath(selectedFile.path); }, [selectedFile, selectedPath]);
  useEffect(() => { if (fileQuery.data) { setDraftContent(fileQuery.data.content); setIsDirty(false); } }, [fileQuery.data]);
  useEffect(() => { if (runStatus.data?.status) setExecutionStatus(runStatus.data.status); }, [runStatus.data]);

  const lineCount = Math.max(1, draftContent.split("\n").length);
  const projectError = projectsQuery.error ? safeError(projectsQuery.error, t.loadError) : "";
  const editorError = fileQuery.error ? safeError(fileQuery.error, t.loadError) : "";
  const selectedProjectFilesLabel = `${files.length} ${files.length === 1 ? "file" : "files"}`;

  const submitMessage = async () => {
    const prompt = message.trim();
    if (!prompt || codingChat.isPending || !selectedProject) return;
    if (!isCodingRequest(prompt)) { setChatError(t.codingOnly); return; }
    setChatError("");
    setChatMessages((current) => [...current, { role: "user", content: prompt }]);
    try {
      let conversationId: number | undefined;
      const conversation = await createConversation.mutateAsync({ projectId: selectedProject.id, title: prompt.slice(0, 200) });
      conversationId = conversation.id;
      const result = await codingChat.mutateAsync({ prompt, conversationId });
      setChatMessages((current) => [...current, { role: "assistant", content: result.answer }]);
      setMessage("");
    } catch (error) {
      setChatError(safeError(error, t.chatError));
    }
  };

  const saveFile = async () => {
    if (!selectedProject || !selectedFile || !isDirty || writeFile.isPending) return;
    try { await writeFile.mutateAsync({ projectId: selectedProject.id, path: selectedFile.path, content: draftContent }); } catch (error) { setChatError(safeError(error, t.loadError)); }
  };

  const approveProjectRun = async () => {
    if (!selectedProject || approveRun.isPending) return;
    setShowApproval(false);
    try { const result = await approveRun.mutateAsync({ projectId: selectedProject.id }); setExecutionStatus(result.status); } catch (error) { setChatError(safeError(error, t.loadError)); }
  };

  const createNewProject = async () => {
    const name = window.prompt(t.newProject);
    if (!name?.trim()) return;
    try { await createProject.mutateAsync({ name: name.trim() }); } catch (error) { setChatError(safeError(error, t.loadError)); }
  };

  const initials = user?.name?.split(" ").map((part: string) => part[0]).join("").slice(0, 2).toUpperCase() || "?";
  const executionLabel = executionStatus === "pending" ? t.pending : executionStatus === "not_started" ? t.notStarted : executionStatus;

  return <div className="studio-shell" dir={isRtl ? "rtl" : "ltr"}>
    <header className="studio-header">
      <div className="brand-lockup"><span className="wordmark-mark" aria-hidden="true">&lt;/&gt;</span><span className="wordmark-name">{t.appName}</span><span className="wordmark-divider" aria-hidden="true" /><span className="wordmark-context">Coding Studio</span></div>
      <div className="header-actions"><div className="language-control" aria-label={t.language}><Languages size={15} aria-hidden="true" />{(["en", "ku", "ar"] as Language[]).map((item) => <button key={item} type="button" className={language === item ? "language-option active" : "language-option"} onClick={() => setLanguage(item)} aria-pressed={language === item}>{item === "ku" ? "کوردی" : item === "ar" ? "العربية" : "EN"}</button>)}</div><IconButton label={isDark ? "Use light theme" : "Use dark theme"} onClick={() => setIsDark((value) => !value)}>{isDark ? <Circle size={16} /> : <Cloud size={16} />}</IconButton><IconButton label="Open settings"><Settings2 size={16} /></IconButton>{isAuthenticated ? <div className="profile-chip" aria-label={user?.name || "Account"}>{initials}</div> : null}</div>
    </header>
    <nav className="mobile-tabs" aria-label="Workspace sections">{(["projects", "editor", "chat"] as WorkspaceTab[]).map((tab) => <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={activeTab === tab ? "mobile-tab active" : "mobile-tab"} aria-current={activeTab === tab ? "page" : undefined}>{tab === "projects" ? <PanelLeft size={16} /> : tab === "editor" ? <Code2 size={16} /> : <MessageSquare size={16} />}{t[tab]}</button>)}</nav>
    {authLoading ? <main className="auth-gate" aria-live="polite"><RotateCcw className="spin" size={22} /><p>{t.loading}</p></main> : !isAuthenticated ? <main className="auth-gate"><ShieldCheck size={30} /><h1>{t.signIn}</h1><p>{t.signInBody}</p><button type="button" className="primary-button" onClick={() => startLogin()}>{t.signIn}</button></main> : <main className="workspace-grid">
      <aside className={activeTab === "projects" ? "project-rail mobile-visible" : "project-rail"} aria-label={t.project}>
        <div className="rail-heading"><div><span className="eyebrow">Workspace</span><h1>{t.project}</h1></div><IconButton label={t.newProject} onClick={() => void createNewProject()}><Plus size={17} /></IconButton></div>
        {projectsQuery.isLoading ? <p className="state-message">{t.loading}</p> : projectError ? <p className="state-message error" role="alert">{projectError}</p> : projects.length === 0 ? <div className="rail-empty"><Sparkles size={17} /><p>{t.noProjects}</p><span>{t.emptyBody}</span><button type="button" className="text-button" onClick={() => void createNewProject()}>{t.newProject} <Plus size={14} /></button></div> : <>
          {projects.map((project) => <button type="button" key={project.id} className={selectedProject?.id === project.id ? "project-card active" : "project-card"} onClick={() => { setSelectedProjectId(project.id); setSelectedPath(null); }}><span className="project-card-icon"><FolderOpen size={16} /></span><span><strong>{project.name}</strong><span>{project.description || "Workspace"} · {project.id === selectedProject?.id ? selectedProjectFilesLabel : "Project"}</span></span><MoreHorizontal size={16} className="muted-icon" /></button>)}
          <div className="rail-section-label"><span>{t.files}</span></div>
          {filesQuery.isLoading ? <p className="state-message">{t.loading}</p> : filesQuery.error ? <p className="state-message error" role="alert">{safeError(filesQuery.error, t.loadError)}</p> : files.length === 0 ? <p className="state-message">{t.noFiles}</p> : <div className="file-tree">{files.map((file) => <button type="button" key={file.id} className={selectedFile?.path === file.path ? "tree-row selected" : "tree-row"} onClick={() => setSelectedPath(file.path)}><FileCode2 size={15} /><span>{file.path}</span></button>)}</div>}
        </>}
        <div className="rail-footer"><GitBranch size={14} /><span>main</span><span className="footer-spacer" /><span className="sync-dot" /> Synced</div>
      </aside>
      <section className={activeTab === "editor" ? "editor-panel mobile-visible" : "editor-panel"} aria-label={t.editor}>
        <div className="panel-toolbar"><div className="breadcrumb"><span className="breadcrumb-dim">{selectedFile?.path.split("/").slice(0, -1).join("/") || "workspace"}</span><span>/</span><strong>{selectedFile?.path.split("/").at(-1) || t.selectFile}</strong></div><div className="toolbar-actions"><span className="save-status">{writeFile.isPending ? <RotateCcw className="spin" size={13} /> : <Check size={13} />} {writeFile.isPending ? t.saving : isDirty ? t.save : t.saved}</span><IconButton label="Search files"><Search size={16} /></IconButton><IconButton label="More editor actions"><MoreHorizontal size={17} /></IconButton></div></div>
        <div className="editor-meta"><div><span className="file-dot" /> {selectedFile?.path || t.selectFile} {isDirty && <span className="dirty-mark">●</span>}</div><span>Plain text</span></div>
        {fileQuery.isLoading ? <div className="editor-empty" aria-live="polite">{t.loading}</div> : editorError ? <div className="editor-empty error" role="alert">{editorError}</div> : !selectedFile ? <div className="editor-empty">{t.selectFile}</div> : <div className="code-editor"><div className="line-numbers" aria-hidden="true">{Array.from({ length: lineCount }, (_, index) => <span key={index}>{String(index + 1).padStart(2, "0")}</span>)}</div><textarea className="code-content editor-textarea" value={draftContent} onChange={(event) => { setDraftContent(event.target.value); setIsDirty(true); }} onBlur={() => void saveFile()} aria-label={`${selectedFile.path} code editor`} spellCheck={false} dir="ltr" /></div>}
        <div className="editor-footer"><span><TerminalSquare size={14} /> Editor</span><span>UTF-8</span><span>Spaces: 2</span><span className="footer-spacer" /><span className="connection-status"><span className="sync-dot" /> Connected</span></div>
        <div className="run-area">{executionStatus !== "not_started" && <span className="execution-success"><ShieldCheck size={16} /> {executionLabel}</span>}<button type="button" className="primary-button" onClick={() => setShowApproval(true)} disabled={!selectedProject || approveRun.isPending}><Play size={16} /> {approveRun.isPending ? t.loading : t.run}</button></div>
      </section>
      <aside className={activeTab === "chat" ? "chat-panel mobile-visible" : "chat-panel"} aria-label={t.chat}>
        <div className="chat-heading"><div><span className="eyebrow">Coding assistant</span><h2>{t.chat}</h2></div><span className="status-pill"><span className="status-pulse" /> {t.ready}</span></div><div className="provider-pill"><div className="provider-icon"><Zap size={14} /></div><div><strong>{t.automatic}</strong><span>{t.routeHelp}</span></div><ShieldCheck size={15} className="provider-check" /></div>
        {showQuota && <div className="quota-alert" role="alert"><AlertCircle size={16} /><div><strong>{t.quotaTitle}</strong><p>{t.quotaBody}</p><button type="button" onClick={() => setShowQuota(false)}>{t.retry}</button></div><button type="button" className="alert-close" aria-label="Dismiss notice" onClick={() => setShowQuota(false)}><X size={14} /></button></div>}
        <div className="conversation" aria-live="polite" aria-atomic="false"><div className="message assistant"><div className="message-avatar"><Sparkles size={14} /></div><div><span className="message-label">Agent</span><p>{selectedProject ? <>I’m ready to work on <code>{selectedProject.name}</code>. Ask for a coding change, explanation, debug pass, or review.</> : t.emptyBody}</p></div></div>{chatMessages.map((chat, index) => <div className={`message ${chat.role === "user" ? "user" : "assistant"}`} key={`${chat.role}-${index}`}><div className="message-avatar">{chat.role === "user" ? <Code2 size={14} /> : <Sparkles size={14} />}</div><div><span className="message-label">{chat.role === "user" ? "You" : "Agent"}</span><pre className="message-content">{chat.content}</pre></div></div>)}{codingChat.isPending && <div className="message assistant loading-message"><div className="message-avatar"><Sparkles size={14} /></div><div><span className="message-label">Agent</span><p><span className="loading-dots"><i /><i /><i /></span> Thinking through the code…</p></div></div>}{chatError && <div className="quota-alert" role="alert"><AlertCircle size={16} /><p>{chatError}</p></div>}</div>
        <div className="chat-composer"><textarea value={message} onChange={(event) => setMessage(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void submitMessage(); }} placeholder={t.askPlaceholder} aria-label={t.askPlaceholder} rows={3} /><div className="composer-footer"><span><Command size={13} /> Enter to send with ⌘↵</span><button type="button" className="send-button" onClick={() => void submitMessage()} disabled={!message.trim() || codingChat.isPending || !selectedProject} aria-label={t.send}>{codingChat.isPending ? <RotateCcw size={15} className="spin" /> : <ArrowUp size={16} />}</button></div></div>
      </aside>
    </main>}
    {showApproval && <div className="approval-backdrop" role="presentation"><section className="approval-dialog" role="dialog" aria-modal="true" aria-labelledby="approval-title"><div className="approval-icon"><ShieldCheck size={20} /></div><div><h2 id="approval-title">{t.approvalTitle}</h2><p>{t.approvalBody}</p><div className="command-preview"><span>•</span> {selectedProject?.name || t.project}</div><div className="dialog-actions"><button type="button" className="secondary-button" onClick={() => setShowApproval(false)}>{t.cancel}</button><button type="button" className="primary-button" onClick={() => void approveProjectRun()}><ShieldCheck size={15} /> {t.approve}</button></div></div></section></div>}
  </div>;
}

export default Home;
