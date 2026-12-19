import {
  Activity,
  AlertCircle,
  ArrowUp,
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  Circle,
  Clock3,
  Code2,
  Command,
  FileCode2,
  FolderOpen,
  GitBranch,
  Languages,
  LayoutDashboard,
  MessageSquare,
  MoreHorizontal,
  PanelLeft,
  Paperclip,
  Play,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { TRPCClientError } from "@trpc/client";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

type Language = "en" | "ku" | "ar";
type WorkspaceTab = "projects" | "editor" | "chat";
type ExecutionStatus = "not_started" | "pending" | "running" | "completed" | "failed";
type ChatMessage = { role: "user" | "assistant" | "error"; content: string };
type OAuthProviderStatus = { google: boolean; apple: boolean };
type ChatAttachment = { name: string; content: string; size: number };

type Copy = {
  appName: string; project: string; projects: string; editor: string; chat: string; automatic: string; ready: string; files: string;
  askPlaceholder: string; send: string; run: string; approvalTitle: string; approvalBody: string; approve: string; cancel: string;
  quotaTitle: string; quotaBody: string; retry: string; emptyTitle: string; emptyBody: string; newProject: string; language: string;
  saved: string; routeHelp: string; signIn: string; signInBody: string; loading: string; loadError: string; noProjects: string;
  noFiles: string; selectFile: string; save: string; saving: string; pending: string; notStarted: string; noExecution: string;
  codingOnly: string; chatError: string; google: string; apple: string; providerSetup: string; providerLoading: string;
};

const copy: Record<Language, Copy> = {
  en: {
    appName: "AI-Agent", project: "Projects", projects: "Projects", editor: "Editor", chat: "Chat", automatic: "Automatic coding route", ready: "Ready", files: "Files",
    askPlaceholder: "Ask for a code change…", send: "Send", run: "Run with approval", approvalTitle: "Approval required", approvalBody: "Approve a run for this project? The backend will report whether execution is connected.", approve: "Approve & run", cancel: "Not now",
    quotaTitle: "Route temporarily limited", quotaBody: "The automatic route is recovering. Your draft is safe; try again in a moment.", retry: "Try again", emptyTitle: "A quiet place to start", emptyBody: "Create a project or connect a workspace to begin coding with your agent.", newProject: "New project", language: "Language", saved: "Saved", routeHelp: "Provider is selected automatically",
    signIn: "Sign in to start coding", signInBody: "Your projects and files are private to your account.", loading: "Loading…", loadError: "Unable to load this workspace.", noProjects: "No projects yet.", noFiles: "No files in this project.", selectFile: "Select a file to edit.", save: "Save", saving: "Saving…", pending: "Approval pending", notStarted: "Not started", noExecution: "Execution is not connected yet.", codingOnly: "Please ask for a coding change, explanation, debug pass, or review.", chatError: "The coding request could not be completed. Your draft is still here.", google: "Google / Gmail", apple: "Apple ID", providerSetup: "This sign-in option is not set up yet.", providerLoading: "Checking sign-in options…",
  },
  ku: {
    appName: "AI-Agent", project: "پڕۆژەکان", projects: "پڕۆژەکان", editor: "دەستکاریکەر", chat: "گفتوگۆ", automatic: "ڕێڕەوی ئۆتۆماتیکی کۆد", ready: "ئامادەیە", files: "فایلەکان",
    askPlaceholder: "داوای گۆڕانکارییەکی کۆد بکە…", send: "بنێرە", run: "جێبەجێکردن بە ڕەزامەندی", approvalTitle: "ڕەزامەندی پێویستە", approvalBody: "ڕەزامەندی جێبەجێکردنی ئەم پڕۆژەیە بدە؟ پشتڕاستکردنەوەکە لەلایەن پشتەوە دەردەکەوێت.", approve: "ڕەزامەندی بدە و جێبەجێ بکە", cancel: "ئێستا نا",
    quotaTitle: "ڕێڕەوەکە کاتی سنووردارە", quotaBody: "ڕێڕەوی ئۆتۆماتیک چاک دەبێتەوە. نووسینەکەت پارێزراوە؛ کەمێک دواتر هەوڵ بدەوە.", retry: "دووبارە هەوڵ بدەوە", emptyTitle: "شوێنێکی بێدەنگ بۆ دەستپێکردن", emptyBody: "پڕۆژەیەک دروست بکە بۆ دەستپێکردنی کۆدکردن.", newProject: "پڕۆژەی نوێ", language: "زمان", saved: "پاشەکەوت کرا", routeHelp: "دابینکەر بە شێوەی ئۆتۆماتیکی هەڵدەبژێردرێت",
    signIn: "بچۆ ژوورەوە بۆ دەستپێکردنی کۆد", signInBody: "پڕۆژە و فایلەکانت تایبەتن بۆ هەژمارەکەت.", loading: "بارکردن…", loadError: "نەتوانرا شوێنی کار باربکرێت.", noProjects: "هێشتا پڕۆژە نییە.", noFiles: "لەم پڕۆژەیەدا فایل نییە.", selectFile: "فایلێک هەڵبژێرە بۆ دەستکاریکردن.", save: "پاشەکەوتکردن", saving: "پاشەکەوتکردن…", pending: "چاوەڕوانی ڕەزامەندی", notStarted: "هێشتا دەستپێنەکراوە", noExecution: "جێبەجێکردن هێشتا پەیوەست نییە.", codingOnly: "تکایە داوای گۆڕانکاری، ڕوونکردنەوە، چاککردنەوە یان پێداچوونەوەی کۆد بکە.", chatError: "داواکارییەکە تەواو نەبوو. نووسینەکەت هەر ماوەتەوە.", google: "گووگڵ / جیمەیل", apple: "Apple ID", providerSetup: "ئەم هەڵبژاردەی چوونەژوورەوەیە هێشتا ڕێک نەخراوە.", providerLoading: "هەڵبژاردەکانی چوونەژوورەوە پشکنین دەکرێن…",
  },
  ar: {
    appName: "AI-Agent", project: "المشاريع", projects: "المشاريع", editor: "المحرر", chat: "المحادثة", automatic: "مسار البرمجة التلقائي", ready: "جاهز", files: "الملفات",
    askPlaceholder: "اطلب تغييراً في الكود…", send: "إرسال", run: "تشغيل بعد الموافقة", approvalTitle: "الموافقة مطلوبة", approvalBody: "هل توافق على تشغيل هذا المشروع؟ سيعرض الخادم ما إذا كان التنفيذ متصلاً.", approve: "موافقة وتشغيل", cancel: "ليس الآن",
    quotaTitle: "المسار محدود مؤقتاً", quotaBody: "المسار التلقائي يتعافى. مسودتك آمنة؛ حاول مرة أخرى بعد قليل.", retry: "حاول مجدداً", emptyTitle: "مساحة هادئة للبدء", emptyBody: "أنشئ مشروعاً لبدء البرمجة مع وكيلك.", newProject: "مشروع جديد", language: "اللغة", saved: "تم الحفظ", routeHelp: "يتم اختيار المزوّد تلقائياً",
    signIn: "سجّل الدخول لبدء البرمجة", signInBody: "مشاريعك وملفاتك خاصة بحسابك.", loading: "جارٍ التحميل…", loadError: "تعذر تحميل مساحة العمل.", noProjects: "لا توجد مشاريع بعد.", noFiles: "لا توجد ملفات في هذا المشروع.", selectFile: "اختر ملفاً لتحريره.", save: "حفظ", saving: "جارٍ الحفظ…", pending: "الموافقة قيد الانتظار", notStarted: "لم يبدأ", noExecution: "التنفيذ غير متصل بعد.", codingOnly: "يرجى طلب تغيير أو شرح أو تصحيح أو مراجعة للكود.", chatError: "تعذر إكمال طلب البرمجة. ما زالت مسودتك هنا.", google: "Google / Gmail", apple: "Apple ID", providerSetup: "خيار تسجيل الدخول هذا غير مُعدّ بعد.", providerLoading: "جارٍ التحقق من خيارات تسجيل الدخول…",
  },
};

function IconButton({ label, children, onClick }: { label: string; children: React.ReactNode; onClick?: () => void }) {
  return <button type="button" aria-label={label} title={label} onClick={onClick} className="icon-button">{children}</button>;
}
function safeError(error: unknown, fallback: string) { return error instanceof TRPCClientError ? error.message : fallback; }
function isCodingRequest(prompt: string) { return /\b(code|coding|debug|bug|fix|refactor|review|typescript|javascript|react|css|html|function|component|api|test|file|implement|explain)\b/i.test(prompt); }

function Home() {
  const [language, setLanguage] = useState<Language>("en");
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("editor");
  const [isDark, setIsDark] = useState(true);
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
  const [oauthProviders, setOauthProviders] = useState<OAuthProviderStatus>({ google: false, apple: false });
  const [oauthProvidersLoading, setOauthProvidersLoading] = useState(true);
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [notice, setNotice] = useState("");
  const attachmentInputRef = useRef<HTMLInputElement>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const t = copy[language];
  const isRtl = language !== "en";
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const projectsQuery = trpc.projects.list.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const projects = projectsQuery.data ?? [];
  const selectedProject = projects.find((project) => project.id === selectedProjectId) ?? projects[0];
  const visibleProjects = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return projects;
    return projects.filter((project) => `${project.name} ${project.description ?? ""}`.toLowerCase().includes(query));
  }, [projects, searchQuery]);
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
  useEffect(() => {
    let active = true;
    void fetch("/api/oauth/providers")
      .then(async (response) => {
        if (!response.ok) throw new Error("Provider status unavailable");
        const value: unknown = await response.json();
        if (!value || typeof value !== "object") throw new Error("Invalid provider status");
        const providers = value as Partial<OAuthProviderStatus>;
        if (active) setOauthProviders({ google: providers.google === true, apple: providers.apple === true });
      })
      .catch(() => { if (active) setOauthProviders({ google: false, apple: false }); })
      .finally(() => { if (active) setOauthProvidersLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => { if (!selectedProjectId && projects[0]) setSelectedProjectId(projects[0].id); }, [projects, selectedProjectId]);
  useEffect(() => { if (selectedFile?.path && selectedFile.path !== selectedPath) setSelectedPath(selectedFile.path); }, [selectedFile, selectedPath]);
  useEffect(() => { if (fileQuery.data) { setDraftContent(fileQuery.data.content); setIsDirty(false); } }, [fileQuery.data]);
  useEffect(() => { if (runStatus.data?.status) setExecutionStatus(runStatus.data.status); }, [runStatus.data]);

  const lineCount = Math.max(1, draftContent.split("\n").length);
  const projectError = projectsQuery.error ? safeError(projectsQuery.error, t.loadError) : "";
  const editorError = fileQuery.error ? safeError(fileQuery.error, t.loadError) : "";
  const selectedProjectFilesLabel = `${files.length} ${files.length === 1 ? "file" : "files"}`;
  const executionLabel = executionStatus === "pending" ? t.pending : executionStatus === "not_started" ? t.notStarted : executionStatus;
  const activityBars = useMemo(() => {
    const values = [projects.length, files.length, chatMessages.length, executionStatus === "not_started" ? 0 : 1];
    const max = Math.max(...values, 1);
    return values.map((value) => Math.max(12, Math.round((value / max) * 100)));
  }, [projects.length, files.length, chatMessages.length, executionStatus]);

  const submitMessage = async () => {
    const prompt = message.trim();
    if ((!prompt && attachments.length === 0) || codingChat.isPending || !selectedProject) return;
    if (!isCodingRequest(prompt) && attachments.length === 0 && !selectedFile) { setChatError(t.codingOnly); return; }
    const currentFileContext = selectedFile && draftContent ? `\n\nCurrent file: ${selectedFile.path}\n\`\`\`\n${draftContent.slice(0, 20_000)}\n\`\`\`` : "";
    const attachmentContext = attachments.map((attachment) => `\n\nAttached file: ${attachment.name}\n\`\`\`\n${attachment.content.slice(0, 12_000)}\n\`\`\``).join("");
    const agentPrompt = `${prompt || "Review the attached code files."}${currentFileContext}${attachmentContext}`.slice(0, 50_000);
    setChatError(""); setChatMessages((current) => [...current, { role: "user", content: prompt }]);
    try { const conversation = await createConversation.mutateAsync({ projectId: selectedProject.id, title: (prompt || attachments[0]?.name || "Code review").slice(0, 200) }); const result = await codingChat.mutateAsync({ prompt: agentPrompt, conversationId: conversation.id }); setChatMessages((current) => [...current, { role: "assistant", content: result.answer }]); setMessage(""); setAttachments([]); } catch (error) { setChatError(safeError(error, t.chatError)); }
  };
  const saveFile = async () => { if (!selectedProject || !selectedFile || !isDirty || writeFile.isPending) return; try { await writeFile.mutateAsync({ projectId: selectedProject.id, path: selectedFile.path, content: draftContent }); } catch (error) { setChatError(safeError(error, t.loadError)); } };
  const approveProjectRun = async () => { if (!selectedProject || approveRun.isPending) return; setShowApproval(false); try { const result = await approveRun.mutateAsync({ projectId: selectedProject.id }); setExecutionStatus(result.status); } catch (error) { setChatError(safeError(error, t.loadError)); } };
  const createNewProject = async () => { const name = window.prompt(t.newProject); if (!name?.trim()) return; try { await createProject.mutateAsync({ name: name.trim() }); } catch (error) { setChatError(safeError(error, t.loadError)); } };
  const handleAttachmentChange = (fileList: FileList | null) => {
    const files = Array.from(fileList ?? []).slice(0, 4);
    for (const file of files) {
      const extension = file.name.toLowerCase().split(".").pop() ?? "";
      const isTextFile = file.type.startsWith("text/") || ["c", "cpp", "cs", "css", "go", "h", "html", "java", "js", "json", "jsx", "md", "py", "rs", "sql", "ts", "tsx", "txt", "xml", "yaml", "yml"].includes(extension);
      if (!isTextFile) { setChatError("Only text and code files can be attached."); continue; }
      if (file.size > 500_000) { setChatError("Each attached file must be smaller than 500 KB."); continue; }
      const reader = new FileReader();
      reader.onload = () => setAttachments((current) => [...current.filter((item) => item.name !== file.name), { name: file.name, content: String(reader.result ?? ""), size: file.size }].slice(-4));
      reader.onerror = () => setChatError(`Unable to read ${file.name}.`);
      reader.readAsText(file);
    }
    if (attachmentInputRef.current) attachmentInputRef.current.value = "";
  };
  const openEditorSearch = () => {
    const query = window.prompt("Find text in the current file");
    if (!query || !draftContent) return;
    const index = draftContent.toLowerCase().indexOf(query.toLowerCase());
    if (index < 0) { setNotice("Text not found in the current file."); return; }
    editorRef.current?.focus();
    editorRef.current?.setSelectionRange(index, index + query.length);
  };
  const initials = user?.name?.split(" ").map((part: string) => part[0]).join("").slice(0, 2).toUpperCase() || "?";
  const startProviderLogin = (provider: keyof OAuthProviderStatus) => {
    if (oauthProviders[provider]) window.location.assign(`/api/oauth/${provider}/start`);
  };
  const navItems = [{ label: "Overview", icon: LayoutDashboard, action: () => setActiveTab("editor") }, { label: t.projects, icon: FolderOpen, action: () => setActiveTab("projects") }, { label: t.editor, icon: Code2, action: () => setActiveTab("editor") }, { label: t.chat, icon: MessageSquare, action: () => setActiveTab("chat") }];

  return <div className="studio-shell" dir={isRtl ? "rtl" : "ltr"}>
    <aside className="crm-sidebar" aria-label="Workspace navigation">
      <div className="sidebar-brand"><span className="brand-glyph">&lt;/&gt;</span><div><strong>{t.appName}</strong><span>CODING STUDIO</span></div></div>
      <div className="sidebar-label">Workspace</div>
      <nav className="sidebar-nav">{navItems.map(({ label, icon: NavIcon, action }, index) => <button key={label} type="button" className={index > 0 && activeTab === (label === t.projects ? "projects" : label === t.chat ? "chat" : "editor") ? "sidebar-link active" : "sidebar-link"} onClick={action}><NavIcon size={17} /><span>{label}</span>{index === 0 && <span className="nav-live" />}</button>)}</nav>
      <div className="sidebar-label">Operations</div>
      <div className="sidebar-nav"><button type="button" className="sidebar-link" onClick={() => setActiveTab("editor")}><BarChart3 size={17} /><span>Activity</span></button><button type="button" className="sidebar-link" onClick={() => setActiveTab("chat")}><CalendarDays size={17} /><span>Sessions</span></button><button type="button" className="sidebar-link" onClick={() => setNotice("Workspace settings are available from the current project controls.")}><Settings2 size={17} /><span>Settings</span></button></div>
      <div className="sidebar-spacer" /><div className="team-caption">Connected workspace</div><div className="team-row"><span className="team-dot" /><span>{selectedProject?.name || "No project selected"}</span><ChevronRight size={14} /></div>
      {isAuthenticated && <div className="sidebar-profile"><span className="profile-chip">{initials}</span><span><strong>{user?.name || "Account"}</strong><small>Private workspace</small></span><MoreHorizontal size={16} /></div>}
    </aside>
    <div className="crm-content">
      <header className="studio-header"><div className="mobile-brand"><span className="brand-glyph">&lt;/&gt;</span><strong>{t.appName}</strong></div><label className="global-search"><Search size={16} /><input aria-label="Search workspace" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search projects, files, conversations" /></label><div className="header-actions"><span className="date-context"><CalendarDays size={15} /> {new Intl.DateTimeFormat(language === "en" ? "en-US" : language, { month: "short", day: "numeric" }).format(new Date())}</span><IconButton label="Notifications" onClick={() => setNotice("No new notifications.")}><Bell size={17} /></IconButton><div className="language-control" aria-label={t.language}><Languages size={15} />{(["en", "ku", "ar"] as Language[]).map((item) => <button key={item} type="button" className={language === item ? "language-option active" : "language-option"} onClick={() => setLanguage(item)} aria-pressed={language === item}>{item === "ku" ? "کوردی" : item === "ar" ? "العربية" : "EN"}</button>)}</div><button type="button" className="new-button" onClick={() => void createNewProject()}><Plus size={16} /> <span>{t.newProject}</span></button></div></header>
      {notice && <div className="quota-alert global-notice" role="status"><AlertCircle size={16} /><p>{notice}</p><button type="button" className="alert-close" aria-label="Dismiss notice" onClick={() => setNotice("")}><X size={14} /></button></div>}
      <nav className="mobile-tabs" aria-label="Workspace sections">{(["projects", "editor", "chat"] as WorkspaceTab[]).map((tab) => <button key={tab} type="button" onClick={() => setActiveTab(tab)} className={activeTab === tab ? "mobile-tab active" : "mobile-tab"} aria-current={activeTab === tab ? "page" : undefined}>{tab === "projects" ? <PanelLeft size={16} /> : tab === "editor" ? <Code2 size={16} /> : <MessageSquare size={16} />}{t[tab]}</button>)}</nav>
      {authLoading ? <main className="auth-gate"><RotateCcw className="spin" size={22} /><p>{t.loading}</p></main> : !isAuthenticated ? <main className="auth-gate"><ShieldCheck size={32} /><h1>{t.signIn}</h1><p>{t.signInBody}</p><button type="button" className="primary-button" onClick={() => startLogin()}>{t.signIn}</button><div className="oauth-options" aria-label={t.signIn}><div className="oauth-option"><button type="button" className="oauth-button" onClick={() => startProviderLogin("google")} disabled={oauthProvidersLoading || !oauthProviders.google}>{t.google}</button>{!oauthProvidersLoading && !oauthProviders.google && <small>{t.providerSetup}</small>}</div><div className="oauth-option"><button type="button" className="oauth-button" onClick={() => startProviderLogin("apple")} disabled={oauthProvidersLoading || !oauthProviders.apple}>{t.apple}</button>{!oauthProvidersLoading && !oauthProviders.apple && <small>{t.providerSetup}</small>}</div>{oauthProvidersLoading && <small className="oauth-loading">{t.providerLoading}</small>}</div></main> : <main className="workspace-main">
        <section className="dashboard-heading"><div><span className="eyebrow">Operational workspace</span><h1>{selectedProject ? selectedProject.name : t.emptyTitle}</h1><p>Scan coding activity, project files, and execution status in one place.</p></div><div className="heading-status"><span className="status-pulse" /> {t.ready}<span className="heading-divider" /> <GitBranch size={14} /> main</div></section>
        <section className="kpi-grid" aria-label="Workspace summary"><article className="kpi-card"><div className="kpi-icon mint"><FolderOpen size={18} /></div><span className="kpi-label">{t.projects}</span><strong>{projects.length}</strong><small>{projects.length ? "Owned workspaces" : t.noProjects}</small><span className="kpi-trace" style={{ height: `${activityBars[0]}%` }} /></article><article className="kpi-card"><div className="kpi-icon blue"><FileCode2 size={18} /></div><span className="kpi-label">{t.files}</span><strong>{files.length}</strong><small>{selectedProject ? `In ${selectedProject.name}` : t.selectFile}</small><span className="kpi-trace" style={{ height: `${activityBars[1]}%` }} /></article><article className="kpi-card"><div className="kpi-icon violet"><MessageSquare size={18} /></div><span className="kpi-label">Conversations</span><strong>{chatMessages.length}</strong><small>{chatMessages.length ? "Messages in this session" : "No messages in this session"}</small><span className="kpi-trace" style={{ height: `${activityBars[2]}%` }} /></article><article className="kpi-card"><div className="kpi-icon amber"><Activity size={18} /></div><span className="kpi-label">Run status</span><strong className="status-value">{executionLabel}</strong><small>{runStatus.isFetching ? "Refreshing status" : t.noExecution}</small><span className={`status-dot ${executionStatus === "failed" ? "error" : executionStatus === "not_started" ? "idle" : ""}`} /></article></section>
        <section className="dashboard-grid"><article className="glass-panel activity-panel"><div className="panel-heading"><div><span className="eyebrow">Workspace signal</span><h2>Project activity</h2></div><span className="panel-chip"><Clock3 size={13} /> Live state</span></div><div className="activity-chart"><div className="chart-grid-lines"><i /><i /><i /></div><div className="bars">{activityBars.map((height, index) => <span key={index} style={{ height: `${height}%` }}><em>{[projects.length, files.length, chatMessages.length, executionStatus === "not_started" ? 0 : 1][index]}</em></span>)}</div></div><div className="chart-axis"><span>Projects</span><span>Files</span><span>Chat</span><span>Runs</span></div><div className="activity-foot"><span><span className="legend-dot" /> Derived from current workspace state</span><span className="mono-meta">{selectedProjectFilesLabel}</span></div></article><article className="glass-panel route-panel"><div className="panel-heading"><div><span className="eyebrow">Coding route health</span><h2>{t.automatic}</h2></div><Zap size={17} className="panel-accent" /></div><div className="route-status"><div className="route-orbit"><span><Check size={19} /></span></div><div><strong>{t.ready}</strong><p>{t.routeHelp}</p></div></div><div className="route-row"><span>Provider route</span><strong>Automatic</strong></div><div className="route-row"><span>Execution</span><strong className={executionStatus === "failed" ? "text-error" : "text-mint"}>{executionLabel}</strong></div><div className="route-row"><span>Project scope</span><strong>{selectedProject ? "Private" : "Empty"}</strong></div></article></section>
      <section className="workspace-grid"><aside className={activeTab === "projects" ? "project-rail mobile-visible" : "project-rail"} aria-label={t.project}><div className="rail-heading"><div><span className="eyebrow">Workspace</span><h2>{t.project}</h2></div><IconButton label={t.newProject} onClick={() => void createNewProject()}><Plus size={17} /></IconButton></div>{projectsQuery.isLoading ? <p className="state-message">{t.loading}</p> : projectError ? <p className="state-message error" role="alert">{projectError}</p> : projects.length === 0 ? <div className="rail-empty"><Sparkles size={17} /><p>{t.noProjects}</p><span>{t.emptyBody}</span><button type="button" className="text-button" onClick={() => void createNewProject()}>{t.newProject} <Plus size={14} /></button></div> : <>{visibleProjects.length === 0 ? <p className="state-message">No matching projects.</p> : visibleProjects.map((project) => <button type="button" key={project.id} className={selectedProject?.id === project.id ? "project-card active" : "project-card"} onClick={() => { setSelectedProjectId(project.id); setSelectedPath(null); }}><span className="project-card-icon"><FolderOpen size={16} /></span><span><strong>{project.name}</strong><span>{project.description || "Workspace"} · {project.id === selectedProject?.id ? selectedProjectFilesLabel : "Project"}</span></span><MoreHorizontal size={16} className="muted-icon" /></button>)}<div className="rail-section-label"><span>{t.files}</span></div>{filesQuery.isLoading ? <p className="state-message">{t.loading}</p> : filesQuery.error ? <p className="state-message error" role="alert">{safeError(filesQuery.error, t.loadError)}</p> : files.length === 0 ? <p className="state-message">{t.noFiles}</p> : <div className="file-tree">{files.map((file) => <button type="button" key={file.id} className={selectedFile?.path === file.path ? "tree-row selected" : "tree-row"} onClick={() => setSelectedPath(file.path)}><FileCode2 size={15} /><span>{file.path}</span></button>)}</div>}</>}<div className="rail-footer"><GitBranch size={14} /><span>main</span><span className="footer-spacer" /><span className="sync-dot" /> Synced</div></aside>
          <section className={activeTab === "editor" ? "editor-panel mobile-visible" : "editor-panel"} aria-label={t.editor}><div className="panel-toolbar"><div className="breadcrumb"><span className="breadcrumb-dim">{selectedFile?.path.split("/").slice(0, -1).join("/") || "workspace"}</span><span>/</span><strong>{selectedFile?.path.split("/").at(-1) || t.selectFile}</strong></div><div className="toolbar-actions"><span className="save-status">{writeFile.isPending ? <RotateCcw className="spin" size={13} /> : <Check size={13} />} {writeFile.isPending ? t.saving : isDirty ? t.save : t.saved}</span><IconButton label="Search files" onClick={openEditorSearch}><Search size={16} /></IconButton><IconButton label="Save current file" onClick={() => void saveFile()}><MoreHorizontal size={17} /></IconButton></div></div><div className="editor-meta"><div><span className="file-dot" /> {selectedFile?.path || t.selectFile} {isDirty && <span className="dirty-mark">●</span>}</div><span>Plain text</span></div>{fileQuery.isLoading ? <div className="editor-empty">{t.loading}</div> : editorError ? <div className="editor-empty error" role="alert">{editorError}</div> : !selectedFile ? <div className="editor-empty">{t.selectFile}</div> : <div className="code-editor"><div className="line-numbers" aria-hidden="true">{Array.from({ length: lineCount }, (_, index) => <span key={index}>{String(index + 1).padStart(2, "0")}</span>)}</div><textarea ref={editorRef} className="code-content editor-textarea" value={draftContent} onChange={(event) => { setDraftContent(event.target.value); setIsDirty(true); }} onBlur={() => void saveFile()} aria-label={`${selectedFile.path} code editor`} spellCheck={false} dir="ltr" /></div>}<div className="editor-footer"><span><TerminalSquare size={14} /> Editor</span><span>UTF-8</span><span>Spaces: 2</span><span className="footer-spacer" /><span className="connection-status"><span className="sync-dot" /> Connected</span></div><div className="run-area">{executionStatus !== "not_started" && <span className="execution-success"><ShieldCheck size={16} /> {executionLabel}</span>}<button type="button" className="primary-button" onClick={() => setShowApproval(true)} disabled={!selectedProject || approveRun.isPending}><Play size={16} /> {approveRun.isPending ? t.loading : t.run}</button></div></section>
          <aside className={activeTab === "chat" ? "chat-panel mobile-visible" : "chat-panel"} aria-label={t.chat}><div className="chat-heading"><div><span className="eyebrow">Coding assistant</span><h2>{t.chat}</h2></div><span className="status-pill"><span className="status-pulse" /> {t.ready}</span></div><div className="provider-pill"><div className="provider-icon"><Zap size={14} /></div><div><strong>{t.automatic}</strong><span>{t.routeHelp}</span></div><ShieldCheck size={15} className="provider-check" /></div>{showQuota && <div className="quota-alert" role="alert"><AlertCircle size={16} /><div><strong>{t.quotaTitle}</strong><p>{t.quotaBody}</p><button type="button" onClick={() => setShowQuota(false)}>{t.retry}</button></div><button type="button" className="alert-close" aria-label="Dismiss notice" onClick={() => setShowQuota(false)}><X size={14} /></button></div>}<div className="conversation" aria-live="polite"><div className="message assistant"><div className="message-avatar"><Sparkles size={14} /></div><div><span className="message-label">Agent</span><p>{selectedProject ? <>I’m ready to work on <code>{selectedProject.name}</code>. Ask for a coding change, explanation, debug pass, or review.</> : t.emptyBody}</p></div></div>{chatMessages.map((chat, index) => <div className={`message ${chat.role === "user" ? "user" : "assistant"}`} key={`${chat.role}-${index}`}><div className="message-avatar">{chat.role === "user" ? <Code2 size={14} /> : <Sparkles size={14} />}</div><div><span className="message-label">{chat.role === "user" ? "You" : "Agent"}</span><pre className="message-content">{chat.content}</pre></div></div>)}{codingChat.isPending && <div className="message assistant loading-message"><div className="message-avatar"><Sparkles size={14} /></div><div><span className="message-label">Agent</span><p><span className="loading-dots"><i /><i /><i /></span> Thinking through the code…</p></div></div>}{chatError && <div className="quota-alert" role="alert"><AlertCircle size={16} /><p>{chatError}</p></div>}</div><div className="chat-composer">{attachments.length > 0 && <div className="attachment-list">{attachments.map((attachment) => <div className="attachment-chip" key={attachment.name}><Paperclip size={12} /><span>{attachment.name}</span><button type="button" aria-label={`Remove ${attachment.name}`} onClick={() => setAttachments((current) => current.filter((item) => item.name !== attachment.name))}><Trash2 size={12} /></button></div>)}</div>}<textarea value={message} onChange={(event) => setMessage(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) void submitMessage(); }} placeholder={t.askPlaceholder} aria-label={t.askPlaceholder} rows={3} /><div className="composer-footer"><span><Command size={13} /> Enter to send with ⌘↵</span><input ref={attachmentInputRef} className="visually-hidden-input" type="file" multiple accept="text/*,.c,.cpp,.cs,.css,.go,.h,.html,.java,.js,.json,.jsx,.md,.py,.rs,.sql,.ts,.tsx,.txt,.xml,.yaml,.yml" onChange={(event) => handleAttachmentChange(event.target.files)} /><button type="button" className="attach-button" onClick={() => attachmentInputRef.current?.click()} aria-label="Attach code or text file"><Paperclip size={15} /></button><button type="button" className="send-button" onClick={() => void submitMessage()} disabled={(!message.trim() && attachments.length === 0) || codingChat.isPending || !selectedProject} aria-label={t.send}>{codingChat.isPending ? <RotateCcw size={15} className="spin" /> : <ArrowUp size={16} />}</button></div></div></aside>
        </section>
      </main>}
      {showApproval && <div className="approval-backdrop" role="presentation"><section className="approval-dialog" role="dialog" aria-modal="true" aria-labelledby="approval-title"><div className="approval-icon"><ShieldCheck size={20} /></div><div><h2 id="approval-title">{t.approvalTitle}</h2><p>{t.approvalBody}</p><div className="command-preview"><span>•</span> {selectedProject?.name || t.project}</div><div className="dialog-actions"><button type="button" className="secondary-button" onClick={() => setShowApproval(false)}>{t.cancel}</button><button type="button" className="primary-button" onClick={() => void approveProjectRun()}><ShieldCheck size={15} /> {t.approve}</button></div></div></section></div>}
    </div>
  </div>;
}

export default Home;
