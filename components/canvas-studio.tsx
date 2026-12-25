"use client";
import ApiSettings from "./api-settings";
import { useEffect, useRef, useState } from "react";
import { Plus, MousePointer2, Hand, Image as ImageIcon, Film, FileText, StickyNote, Settings2, Download, Upload, ChevronDown, ChevronRight, Play, Check, Link2, Minus, Maximize, Undo2, Redo2, Copy, Trash2, X, Layers, Clapperboard, ArrowUpRight, PanelRightClose, Search, Folder, HelpCircle, LoaderCircle, Unplug, Wallet, ExternalLink } from "lucide-react";
import { initialProject, parseProject, canConnect, labels, defaults, cost, PHOTO, PHOTO2, type Item, type Project, type Kind, type Provider } from "../lib/canvas-core";
type ModelKind = "script" | "image" | "video";
const icons = { script: FileText, image: ImageIcon, video: Film, reference: Layers, note: StickyNote };
const id = () => crypto.randomUUID();
export default function CanvasStudio() {
    const [p, setP] = useState<Project>(initialProject), [selected, setSelected] = useState("frame1"), [view, setView] = useState({ x: 35, y: 25, z: .68 }), [mode, setMode] = useState("select"), [link, setLink] = useState<string | null>(null), [demo, setDemo] = useState(true), [modal, setModal] = useState<string | null>(null), [tab, setTab] = useState<ModelKind>("video"), [providers, setProviders] = useState(defaults), [toast, setToast] = useState(""), [ready, setReady] = useState(false), [strip, setStrip] = useState(true), [inspect, setInspect] = useState(true), [busy, setBusy] = useState(false), [saveStatus, setSaveStatus] = useState("本地自动保存"), [query, setQuery] = useState("");
    const stage = useRef<HTMLDivElement>(null), importer = useRef<HTMLInputElement>(null), uploader = useRef<HTMLInputElement>(null), drag = useRef<{
        id?: string;
        x: number;
        y: number;
        ox: number;
        oy: number;
    } | null>(null), history = useRef<Project[]>([]), future = useRef<Project[]>([]), current = useRef(p), running = useRef(false), stop = useRef(false);
    current.current = p;
    const node = p.nodes.find(n => n.id === selected), kind: ModelKind = node?.kind === "video" ? "video" : node?.kind === "script" ? "script" : "image", conf = providers[kind], estimate = node ? cost(node, conf) : 0;
    const notify = (s: string) => setToast(s);
    useEffect(() => { try {
        const stored = localStorage.getItem("muse-project-v1");
        if (stored)
            setP(parseProject(JSON.parse(stored)));
        const settings = localStorage.getItem("muse-providers-v1");
        if (settings) {
            const loaded = JSON.parse(settings), next = { ...defaults };
            for (const k of ["script", "image", "video"] as ModelKind[]) {
                if (loaded[k] && typeof loaded[k].base === "string" && typeof loaded[k].model === "string" && Number.isFinite(loaded[k].price))
                    next[k] = { ...loaded[k], key: "" };
            }
            setProviders(next);
        }
    }
    catch {
        notify("未能读取本地项目，已打开示例画布");
    } setReady(true); }, []);
    useEffect(() => { if (!ready)
        return; const t = setTimeout(() => { try {
        localStorage.setItem("muse-project-v1", JSON.stringify(p));
        setSaveStatus("已保存到此浏览器");
    }
    catch {
        setSaveStatus("存储空间不足，请导出项目");
    } }, 500); return () => clearTimeout(t); }, [p, ready]);
    useEffect(() => { if (!ready)
        return; const clean = Object.fromEntries(Object.entries(providers).map(([k, v]) => [k, { ...v, key: "" }])); localStorage.setItem("muse-providers-v1", JSON.stringify(clean)); }, [providers, ready]);
    useEffect(() => { if (!toast)
        return; const t = setTimeout(() => setToast(""), 4500); return () => clearTimeout(t); }, [toast]);
    const checkpoint = () => { history.current = [...history.current.slice(-29), structuredClone(current.current)]; future.current = []; };
    const commit = (fn: (v: Project) => Project) => { checkpoint(); setP(fn); };
    const update = (patch: Partial<Item>, track = false) => { if (track)
        checkpoint(); setP(v => ({ ...v, nodes: v.nodes.map(n => n.id === selected ? { ...n, ...patch } : n) })); };
    const undo = () => { const prev = history.current.pop(); if (prev) {
        future.current.push(current.current);
        setP({ ...prev, spent: current.current.spent });
    } };
    const redo = () => { const next = future.current.pop(); if (next) {
        history.current.push(current.current);
        setP({ ...next, spent: current.current.spent });
    } };
    const add = (k: Kind) => { const rect = stage.current?.getBoundingClientRect(); const n: Item = { id: id(), kind: k, title: `${labels[k]} ${p.nodes.filter(n => n.kind === k).length + 1}`, x: ((rect?.width || 800) / 2 - view.x) / view.z - 160, y: ((rect?.height || 600) / 2 - view.y) / view.z - 120, prompt: "", ratio: "16:9", seconds: 5 }; commit(v => ({ ...v, nodes: [...v.nodes, n] })); setSelected(n.id); };
    const fit = () => { if (!stage.current || !p.nodes.length)
        return; const minX = Math.min(...p.nodes.map(n => n.x)), minY = Math.min(...p.nodes.map(n => n.y)), maxX = Math.max(...p.nodes.map(n => n.x + 320)), maxY = Math.max(...p.nodes.map(n => n.y + 320)); const z = Math.max(.2, Math.min(1, (stage.current.clientWidth - 100) / (maxX - minX), (stage.current.clientHeight - 110) / (maxY - minY))); setView({ z, x: (stage.current.clientWidth - (maxX - minX) * z) / 2 - minX * z, y: 50 - minY * z }); };
    const remove = () => { if (!node)
        return; commit(v => ({ ...v, nodes: v.nodes.filter(n => n.id !== selected), edges: v.edges.filter(e => e.from !== selected && e.to !== selected) })); setSelected(""); };
    const duplicate = () => { if (!node)
        return; const n = { ...node, id: id(), title: node.title + " · 副本", x: node.x + 50, y: node.y + 50, jobId: undefined }; commit(v => ({ ...v, nodes: [...v.nodes, n] })); setSelected(n.id); };
    const connect = (to: string) => { if (!link)
        return; if (canConnect(p.nodes, p.edges, link, to)) {
        commit(v => ({ ...v, edges: [...v.edges, { from: link, to }] }));
        notify("已连接：上游内容会传给下游");
    }
    else
        notify("无法连接：请避免重复连线或循环"); setLink(null); };
    const download = (name: string, value: string, type = "application/json") => { const u = URL.createObjectURL(new Blob([value], { type })); const a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
    const exportProject = () => download(`${p.title}.muse.json`, JSON.stringify(p, null, 2));
    async function importProject(file?: File) { if (!file)
        return; if (busy) {
        notify("请等待当前任务结束后导入");
        return;
    } try {
        if (file.size > 10000000)
            throw Error("项目文件不能超过 10 MB");
        const parsed = parseProject(JSON.parse(await file.text()));
        commit(() => parsed);
        setSelected(parsed.nodes[0]?.id || "");
        notify("项目已导入");
    }
    catch (e) {
        notify((e as Error).message);
    } }
    async function upload(file?: File) { if (!file)
        return; if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 2000000) {
        notify("请上传 2 MB 以内的 PNG、JPG 或 WebP 图片");
        return;
    } const reader = new FileReader(); reader.onload = () => { const n: Item = { id: id(), kind: "reference", title: file.name, x: 120 - view.x / view.z, y: 160 - view.y / view.z, prompt: "参考素材", media: String(reader.result), ratio: "16:9", seconds: 5 }; commit(v => ({ ...v, nodes: [...v.nodes, n] })); setSelected(n.id); }; reader.readAsDataURL(file); }
    const patchNode = (nid: string, patch: Partial<Item>) => setP(v => ({ ...v, nodes: v.nodes.map(n => n.id === nid ? { ...n, ...patch } : n) }));
    async function request(operation: string, n: Item, c: Provider, extra: Record<string, unknown> = {}) { const upstream = current.current.edges.filter(e => e.to === n.id).map(e => current.current.nodes.find(x => x.id === e.from)).filter(Boolean) as Item[]; const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json", "X-Provider-Key": c.key }, body: JSON.stringify({ operation, base: c.base, model: c.model, prompt: [...upstream.filter(x => x.kind === "script" || x.kind === "note").map(x => x.output || x.prompt), n.prompt].filter(Boolean).join("\n\n"), images: upstream.filter(x => (x.kind === "image" || x.kind === "reference") && x.media).map(x => x.media).slice(0, 4), ratio: n.ratio, seconds: n.seconds, ...extra }), signal: AbortSignal.timeout(150000) }); const data = await res.json() as Record<string, string>; if (!res.ok)
        throw Error(data.error || "请求失败"); return data; }
    async function poll(n: Item, c: Provider, jobId: string) { for (let i = 0; i < 20; i++) {
        if (stop.current) {
            patchNode(n.id, { status: "已暂停查询" });
            return;
        }
        const result = await request("poll", n, c, { jobId });
        if (result.status === "succeeded") {
            patchNode(n.id, { media: result.url, status: "已完成" });
            notify("视频镜头已生成");
            return;
        }
        if (["failed", "cancelled", "expired"].includes(result.status))
            throw Error(result.error || "供应商任务失败，请核对供应商账单");
        patchNode(n.id, { status: "排队中" });
        await new Promise(r => setTimeout(r, 15000));
    } patchNode(n.id, { status: "待继续查询" }); notify("任务仍在供应商队列中，可稍后继续查询"); }
    async function generate(resume = false) {
        if (!node || running.current)
            return;
        if (!["script", "image", "video"].includes(node.kind)) {
            notify("参考素材和便签无需生成");
            return;
        }
        if (!node.prompt.trim() && !resume) {
            notify("请先填写创作描述");
            return;
        }
        if (!demo && (!conf.key || !conf.model)) {
            setTab(kind);
            setModal("api");
            notify("请填写该节点使用的 API Key 和模型 ID");
            return;
        }
        if (!demo && !resume && (!Number.isFinite(conf.price) || conf.price <= 0)) {
            setTab(kind);
            setModal("api");
            notify("请先填写用于预算的单价");
            return;
        }
        if (!demo && !resume && p.spent + estimate > p.budget) {
            notify("本项目的预估额度不足，请调整预算");
            return;
        }
        running.current = true;
        stop.current = false;
        setBusy(true);
        const snapshot = { ...node };
        try {
            if (resume && snapshot.jobId) {
                await poll(snapshot, conf, snapshot.jobId);
                return;
            }
            checkpoint();
            patchNode(snapshot.id, { status: "生成中", jobId: undefined });
            if (demo) {
                await new Promise(r => setTimeout(r, 1100));
                if (snapshot.kind === "script")
                    patchNode(snapshot.id, { output: "镜头 01｜远景 · 5 秒\n旅人登上山脊，夕阳从远处云海落下。\n镜头 02｜特写 · 5 秒\n指尖掠过被风吹动的草叶。\n镜头 03｜大全景 · 5 秒\n人物走向天际，画面渐暗。\n\n这是示例分镜，请接入文本 API 生成你的故事。", status: "演示完成" });
                else if (snapshot.kind === "image")
                    patchNode(snapshot.id, { media: snapshot.media || PHOTO2, status: "演示完成" });
                else
                    patchNode(snapshot.id, { status: "演示完成", output: "真实视频需在 API 接入中配置服务商。演示模式仅预演流程，不生成视频。" });
                notify("演示完成 · 使用示例内容，费用 ¥0");
                return;
            }
            setP(v => ({ ...v, spent: Math.round((v.spent + estimate) * 10000) / 10000 }));
            const result = await request(snapshot.kind, snapshot, conf);
            if (snapshot.kind === "video") {
                patchNode(snapshot.id, { jobId: result.id, status: "排队中" });
                await poll(snapshot, conf, result.id);
            }
            else
                patchNode(snapshot.id, { ...(snapshot.kind === "script" ? { output: result.text } : { media: result.url }), status: "已完成" });
        }
        catch (e) {
            patchNode(snapshot.id, { status: "请求异常" });
            notify(`${(e as Error).message}。已提交的请求请核对供应商状态，系统不会自动重试。`);
        }
        finally {
            running.current = false;
            setBusy(false);
        }
    }
    function createStoryboards() { if (!node)
        return; const source = node.output || node.prompt; const lines = source.split(/\n+/).filter(s => s.trim()).slice(0, 6); if (!lines.length) {
        notify("先写一点故事或生成剧本");
        return;
    } const created = lines.map((line, i): Item => ({ id: id(), kind: "image", title: `分镜 ${String(i + 1).padStart(2, "0")}`, x: node.x + 400 + Math.floor(i / 3) * 380, y: node.y + (i % 3) * 350, prompt: line, ratio: node.ratio, seconds: 5 })); commit(v => ({ ...v, nodes: [...v.nodes, ...created], edges: [...v.edges, ...created.map(n => ({ from: node.id, to: n.id }))] })); notify("已按段落拆成分镜，可逐张调整画面描述"); }
    useEffect(() => { const onKey = (e: KeyboardEvent) => { const t = e.target as HTMLElement; if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || t.isContentEditable)
        return; if (e.key === "Escape") {
        setModal(null);
        setLink(null);
    } if (e.code === "Space") {
        e.preventDefault();
        setMode("pan");
    } if ((e.ctrlKey || e.metaKey) && e.key === "z") {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
    } if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        exportProject();
    } if ((e.key === "Delete" || e.key === "Backspace") && !busy)
        remove(); }; const up = (e: KeyboardEvent) => { if (e.code === "Space")
        setMode("select"); }; window.addEventListener("keydown", onKey); window.addEventListener("keyup", up); return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("keyup", up); }; });
    const providerField = (field: keyof Provider, value: string | number) => setProviders(v => ({ ...v, [tab]: { ...v[tab], [field]: value } }));
    return <main className="studio">
 <header className="topbar"><a className="brand" href="/" aria-label="幕思首页"><span className="brandmark"><Clapperboard size={23}/></span><b>幕思<span>MUSE</span></b></a><div className="top-divider"/><div className="project-heading"><span className="breadcrumb">我的工作空间 <ChevronRight size={12}/> 影像项目</span><input aria-label="项目名称" value={p.title} onChange={e => setP(v => ({ ...v, title: e.target.value }))}/></div><span className="saved"><Check size={13}/>{saveStatus}</span><div className="top-actions"><button className={demo ? "demo-switch" : "live-switch"} onClick={() => setDemo(!demo)}><span />{demo ? "演示模式 · 不计费" : "真实 API 模式"}<ChevronDown size={13}/></button><button className="outline" onClick={() => setModal("api")}><Unplug size={16}/>API 接入</button><button className="accent" onClick={exportProject}><Download size={16}/>导出项目</button></div></header>
 <div className="workspace"><aside className="sidebar"><div className="workspace-name"><span className="avatar">H</span><div><b>我的创作空间</b><small>个人工作室</small></div><ChevronDown size={14}/></div><nav><button className="nav-active" onClick={() => setModal(null)}><Layers size={17}/>创作画布<span className="nav-count">1</span></button><button onClick={() => setModal("assets")}><Folder size={17}/>素材库<span className="nav-count">{p.nodes.filter(n => n.media).length}</span></button><button onClick={() => setModal("tasks")}><Clapperboard size={17}/>生成记录<span className="nav-count">{p.nodes.filter(n => n.status).length}</span></button></nav><div className="section-label">创作工具 <span>点击添加</span></div><div className="tool-list">{(["script", "image", "video", "reference", "note"] as Kind[]).map(k => { const Icon = icons[k]; return <button key={k} onClick={() => k === "reference" ? uploader.current?.click() : add(k)}><span className={`tool-icon ${k}`}><Icon size={17}/></span><span>{labels[k]}<small>{{ script: "构思故事与分镜", image: "把想象变成画面", video: "从静帧到动态镜头", reference: "导入角色与视觉参考", note: "记下闪现的想法" }[k]}</small></span><Plus size={14}/></button>; })}</div><div className="section-label">当前画布 <span>{p.nodes.length} 个节点</span></div><div className="node-tree">{p.nodes.map(n => <button className={selected === n.id ? "tree-selected" : ""} key={n.id} onClick={() => { setSelected(n.id); if (stage.current)
        setView(v => ({ ...v, x: stage.current!.clientWidth / 2 - (n.x + 160) * v.z, y: 100 - n.y * v.z })); }}><span className={`tiny-dot ${n.kind}`}/><span>{n.title}</span></button>)}</div><div className="sidebar-bottom"><div className="budget-tile"><div><Wallet size={15}/>把预算用在好镜头上</div><p>先确认关键帧，再生成视频。</p><button onClick={() => setModal("budget")}>项目预算 <b>¥{p.budget.toFixed(2)}</b></button></div><button className="help-button" onClick={() => setModal("help")}><HelpCircle size={16}/>使用指南 <span>?</span></button></div></aside>
 <section className="main-area"><div className="canvas-toolbar"><div className="view-tabs"><button className="active" onClick={() => setStrip(false)}><Layers size={15}/>自由画布</button><button className={strip ? "active-secondary" : ""} onClick={() => setStrip(!strip)}><Film size={15}/>分镜预览</button></div><div className="canvas-toolbar-right"><span className="quiet">{p.nodes.length} 个节点 · {p.edges.length} 条连线</span><button title="撤销 Ctrl+Z" aria-label="撤销" onClick={undo}><Undo2 size={17}/></button><button title="重做" aria-label="重做" onClick={redo}><Redo2 size={17}/></button><i /><button aria-label="切换属性面板" onClick={() => setInspect(!inspect)}><PanelRightClose size={17}/></button></div></div>
 <div className="canvas-wrap"><div className={`canvas ${mode === "pan" ? "pan-mode" : ""}`} ref={stage} onWheel={e => { if (e.target instanceof Element && e.target.closest(".node"))
        return; const r = e.currentTarget.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const z = Math.max(.2, Math.min(1.6, view.z * (e.deltaY > 0 ? .92 : 1.08))); setView({ z, x: x - (x - view.x) * z / view.z, y: y - (y - view.y) * z / view.z }); }} onPointerDown={e => { if (e.target !== e.currentTarget)
        return; setLink(null); drag.current = { x: e.clientX, y: e.clientY, ox: view.x, oy: view.y }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => { const d = drag.current; if (!d)
        return; if (d.id)
        setP(v => ({ ...v, nodes: v.nodes.map(n => n.id === d.id ? { ...n, x: d.ox + (e.clientX - d.x) / view.z, y: d.oy + (e.clientY - d.y) / view.z } : n) }));
    else
        setView(v => ({ ...v, x: d.ox + e.clientX - d.x, y: d.oy + e.clientY - d.y })); }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}>
 <div className="canvas-intro"><span>YOUR NEXT STORY STARTS HERE</span><b>把灵感，连成一部短片。</b></div><div className="world" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}><svg className="wires" width="1" height="1">{p.edges.map(e => { const a = p.nodes.find(n => n.id === e.from), b = p.nodes.find(n => n.id === e.to); if (!a || !b)
        return null; return <g key={e.from + e.to}><path className="wire-hit" d={`M${a.x + 320} ${a.y + 137} C${a.x + 375} ${a.y + 137},${b.x - 75} ${b.y + 137},${b.x} ${b.y + 137}`} onClick={() => { commit(v => ({ ...v, edges: v.edges.filter(x => x !== e) })); }}/><path className="wire" d={`M${a.x + 320} ${a.y + 137} C${a.x + 375} ${a.y + 137},${b.x - 75} ${b.y + 137},${b.x} ${b.y + 137}`}/></g>; })}</svg>
 {p.nodes.map(n => { const Icon = icons[n.kind]; return <article className={`node ${selected === n.id ? "selected" : ""} node-${n.kind}`} key={n.id} style={{ left: n.x, top: n.y }} onClick={() => setSelected(n.id)}><button className={`port port-in ${link ? "available" : ""}`} title="输入端口：接收上游内容" aria-label={`${n.title} 输入端口`} onClick={e => { e.stopPropagation(); connect(n.id); }}/><button className={`port port-out ${link === n.id ? "linking" : ""}`} title="输出端口：点击后选择另一节点的输入端口" aria-label={`${n.title} 输出端口`} onClick={e => { e.stopPropagation(); setLink(n.id); notify("再点击目标节点左侧的输入端口"); }}/><div className="node-header" onPointerDown={e => { if ((e.target as HTMLElement).closest("button"))
        return; e.stopPropagation(); checkpoint(); setSelected(n.id); drag.current = { id: n.id, x: e.clientX, y: e.clientY, ox: n.x, oy: n.y }; stage.current?.setPointerCapture(e.pointerId); }}><span className={`node-kind ${n.kind}`}><Icon size={15}/>{labels[n.kind]}</span><span className="node-drag">⠿</span></div><div className="node-title">{n.title}</div>{n.media ? <div className="node-media">{n.kind === "video" ? <video src={n.media} controls preload="metadata"/> : <img src={n.media} alt={n.title} draggable={false}/>}<span className="media-label">{n.status || "参考素材"}</span></div> : n.kind === "video" ? <div className="video-placeholder"><div><Play size={25}/></div><b>从这一帧，出发</b><span>连接关键帧，生成动态镜头</span></div> : <p className="node-text">{n.output || n.prompt || "点击节点，在右侧写下你的想法…"}</p>}<footer className="node-footer"><span>{n.kind === "video" ? `${n.seconds}s · ${n.ratio}` : n.kind === "script" ? "故事 / 分镜" : n.kind === "note" ? "灵感备忘" : n.ratio}</span><span className={n.status === "生成中" || n.status === "排队中" ? "working" : ""}>{n.status === "生成中" || n.status === "排队中" ? <LoaderCircle size={12} className="spin"/> : n.status === "已完成" ? <Check size={12}/> : null}{n.status || "待创作"}</span></footer></article>; })}</div>
 {!p.nodes.length && <div className="empty-canvas"><Clapperboard size={40}/><h2>每部短片，都从一个想法开始。</h2><button className="accent" onClick={() => add("script")}><Plus size={16}/>写下第一个故事</button></div>}
 <div className="float-tools"><button className={mode === "select" ? "active" : ""} aria-label="选择工具" onClick={() => setMode("select")}><MousePointer2 size={19}/></button><button className={mode === "pan" ? "active" : ""} aria-label="移动画布" onClick={() => setMode("pan")}><Hand size={19}/></button><i /><button aria-label="新增图片节点" onClick={() => add("image")}><Plus size={22}/></button></div><div className="canvas-hint">{link ? "点击目标节点左侧圆点以连接" : "拖动空白处平移 · 滚轮缩放 · 拖动节点标题移动"}</div><div className="zoom-control"><button aria-label="缩小" onClick={() => setView(v => ({ ...v, z: Math.max(.2, v.z - .1) }))}><Minus size={14}/></button><span>{Math.round(view.z * 100)}%</span><button aria-label="放大" onClick={() => setView(v => ({ ...v, z: Math.min(1.6, v.z + .1) }))}><Plus size={14}/></button><i /><button title="适应画布" aria-label="适应画布" onClick={fit}><Maximize size={15}/></button></div></div>
 {strip && <div className="story-strip"><div className="strip-label"><Film size={17}/><b>分镜预览</b><small>按画布顺序</small><button onClick={() => setStrip(false)} aria-label="收起分镜"><X size={14}/></button></div><div className="strip-cards">{p.nodes.filter(n => n.kind === "image" || n.kind === "video").map((n, i) => <button key={n.id} className={selected === n.id ? "selected" : ""} onClick={() => setSelected(n.id)}>{n.media && n.kind !== "video" ? <img src={n.media} alt=""/> : <Film size={25}/>}<span><b>{String(i + 1).padStart(2, "0")}</b>{n.title}<small>{n.kind === "video" ? `${n.seconds} 秒` : "关键帧"}</small></span></button>)}<button className="new-scene" onClick={() => add("image")}><Plus size={20}/><span>新增镜头</span></button></div></div>}
 </div></section>
 {inspect && <aside className="inspector"><div className="inspector-header"><Settings2 size={16}/><b>节点设置</b><span>{node ? labels[node.kind] : "未选择"}</span></div>{node ? <><div className="inspector-scroll"><div className="inspector-node-label"><span className={`tiny-dot ${node.kind}`}/>{labels[node.kind]}<div><button title="复制节点" aria-label="复制节点" onClick={duplicate}><Copy size={14}/></button><button title="删除节点" aria-label="删除节点" onClick={remove} disabled={busy}><Trash2 size={14}/></button></div></div><label>节点名称<input value={node.title} onFocus={checkpoint} onChange={e => update({ title: e.target.value })}/></label><div className="field-heading"><label htmlFor="prompt">创作描述</label><span>{node.prompt.length} 字</span></div><textarea id="prompt" value={node.prompt} onFocus={checkpoint} onChange={e => update({ prompt: e.target.value })} placeholder="描述主体、场景、光线，以及你想要的镜头语言…"/><div className="prompt-tags">{["电影感", "自然光", "胶片质感"].map(t => <button key={t} onClick={() => update({ prompt: node.prompt + "，" + t }, true)}>+ {t}</button>)}</div>{node.output && <div className="output-box"><b>生成内容</b><pre>{node.output}</pre><button onClick={() => download(`${node.title}.txt`, node.output!, "text/plain")}><Download size={13}/>保存文本</button></div>}
 {node.kind === "script" && <button className="outline wide" onClick={createStoryboards}><Clapperboard size={15}/>按段落拆为分镜</button>}
 {p.edges.some(e => e.to === node.id) && <div className="input-summary"><Link2 size={14}/><span>已连接 {p.edges.filter(e => e.to === node.id).length} 个上游节点<br /><small>文本作为上下文，图片作为视觉参考</small></span></div>}
 {["script", "image", "video"].includes(node.kind) && <><div className="divider"/><div className="field-heading"><label>生成模型</label><button className="text-button" onClick={() => { setTab(kind); setModal("api"); }}>配置 <Settings2 size={12}/></button></div><button className="model-select" onClick={() => { setTab(kind); setModal("api"); }}><span className={`model-logo ${kind}`}><span>✦</span></span><span><b>{demo ? kind === "video" ? "视频流程预演" : kind === "image" ? "关键帧预演" : "故事分镜预演" : conf.model || "选择外部模型"}</b><small>{demo ? "演示内容 · 不发起 API 调用" : conf.key ? "已填入 API Key · 尚需供应商验证" : "需要 API Key"}</small></span><ChevronDown size={14}/></button>{node.kind !== "script" && <><label>画面比例</label><div className="ratio-options">{["16:9", "9:16", "1:1"].map(r => <button className={node.ratio === r ? "active" : ""} key={r} onClick={() => update({ ratio: r }, true)}><span style={{ width: r === "9:16" ? 9 : 16, height: r === "16:9" ? 9 : 16 }}/>{r}</button>)}</div>{node.kind === "video" && <><label>镜头时长</label><div className="segment">{[5, 10].map(s => <button className={node.seconds === s ? "active" : ""} key={s} onClick={() => update({ seconds: s }, true)}>{s} 秒</button>)}</div></>}</>}
 </>}
 <div className="economy-tip"><span>✧</span><div><b>好镜头，也可以省着拍。</b><p>先用关键帧确认构图和角色，再生成 5 秒镜头；满意后延长。</p></div></div></div><div className="inspector-bottom">{["script", "image", "video"].includes(node.kind) ? <><div className="estimate"><span>本次预估</span><b>¥{demo ? "0.00" : estimate.toFixed(2)}<small> {demo ? "免费演示" : "按配置单价"}</small></b></div><button className="generate" disabled={busy} onClick={() => generate()}>{busy ? <LoaderCircle size={17} className="spin"/> : <Play size={16} fill="currentColor"/>}{busy ? "正在处理…" : demo ? "预演这个节点" : "生成这个节点"}<span>{demo ? "DEMO" : "API"}</span></button>{node.jobId && <button className="text-button wide" disabled={busy} onClick={() => generate(true)}>继续查询已有视频任务</button>}{busy && node.kind === "video" && <button className="text-button wide" onClick={() => { stop.current = true; notify("将停止后续查询；供应商生成任务仍会继续"); }}>暂停后续查询</button>}<p className="cost-note">{demo ? "当前为演示模式，使用预设素材。" : "实际费用以供应商账单为准，不自动重试。"}</p></> : <button className="outline wide" onClick={() => uploader.current?.click()}><Upload size={15}/>导入参考图片</button>}</div></> : <div className="inspector-empty"><MousePointer2 size={28}/><p>选择一个节点<br />开始雕琢你的镜头</p></div>}</aside>}
 </div><input ref={importer} type="file" accept=".json" hidden onChange={e => { importProject(e.target.files?.[0]); e.target.value = ""; }}/><input ref={uploader} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={e => { upload(e.target.files?.[0]); e.target.value = ""; }}/>
 {toast && <div className="toast" role="status"><span>✦</span>{toast}<button onClick={() => setToast("")} aria-label="关闭提示"><X size={14}/></button></div>}
 {modal && <div className="modal-backdrop" onClick={() => setModal(null)}><section className={`modal modal-${modal}`} role="dialog" aria-modal="true" aria-label={{ api: "API 接入", help: "使用指南", budget: "项目预算", assets: "素材库", tasks: "生成记录" }[modal]} onClick={e => e.stopPropagation()}><div className="modal-title"><div><span className="eyebrow">MUSE WORKSPACE</span><h2>{{ api: "连接你的创作引擎", help: "从灵感，到第一个镜头", budget: "给创作一个预算", assets: "你的视觉素材库", tasks: "生成记录" }[modal]}</h2></div><button className="close" onClick={() => setModal(null)} aria-label="关闭弹窗"><X size={20}/></button></div>
 {modal === "api" && <ApiSettings tab={tab} setTab={setTab} providers={providers} setProvider={(k,v)=>setProviders(old=>({...old,[k]:v}))} done={()=>{setModal(null);notify("配置已更新；API Key 在刷新页面后清除");}}/>}
 {modal === "budget" && <><p className="modal-lead">这是本地预估额度，用于在提交前拦住超预算的任务。已提交的失败请求也保留估算，不代表供应商实际扣款。</p><label>项目预估上限（元）<input type="number" min="0" value={p.budget} onChange={e => setP(v => ({ ...v, budget: Math.max(0, Number(e.target.value)) }))}/></label><div className="budget-stats"><div><small>已提交预估</small><b>¥{p.spent.toFixed(2)}</b></div><div><small>剩余预估额度</small><b>¥{Math.max(0, p.budget - p.spent).toFixed(2)}</b></div></div><p className="config-note">仅覆盖此浏览器中的当前项目，不是供应商账户的扣费上限。导入备份或撤销历史可能恢复旧的估算值。</p><button className="accent wide" onClick={() => setModal(null)}>保存预算</button></>}
 {modal === "help" && <><div className="guide-grid"><div><span>01</span><h3>先把故事摆出来</h3><p>添加剧本节点，写下故事。点击“按段落拆为分镜”即可创建关键帧节点。</p></div><div><span>02</span><h3>让节点连起来</h3><p>先点击上游右侧圆点，再点击下游左侧圆点。剧本传递文字，图片传递视觉参考；点击连线可删除。</p></div><div><span>03</span><h3>先静帧，再视频</h3><p>配置各类 API，切换真实模式，逐个生成。确认关键帧后，再生成 5 秒的视频镜头。</p></div><div><span>04</span><h3>把工作带走</h3><p>项目自动存到当前浏览器。导出 JSON 保留画布，视频和图片可在结果中打开并另存。</p></div></div><div className="help-actions"><button className="outline" onClick={() => importer.current?.click()}><Upload size={16}/>导入项目</button><button className="outline" onClick={exportProject}><Download size={16}/>导出项目</button><button className="outline" onClick={() => { if (busy) {
            notify("请等待当前任务完成");
            return;
        } commit(() => ({ ...initialProject(), nodes: [], edges: [], title: "我的新短片" })); setSelected(""); setModal(null); }}>新建空白画布</button></div><p className="config-note">当前版本为个人创作 MVP：支持剧本、关键帧与镜头生成。分镜预览不负责剪辑合成；暂不含多人协作、音轨时间线、局部重绘和抠图。示例摄影来自 Unsplash。</p><p className="config-note"><a href="https://www.liblib.tv/" target="_blank" rel="noreferrer">LibTV 功能参考</a> · <a href="https://jimeng.jianying.com/" target="_blank" rel="noreferrer">即梦功能参考</a> · <a href="https://docs.volcengine.com/docs/ark/model-pricing" target="_blank" rel="noreferrer">火山方舟官方定价</a></p></>}
 {modal === "assets" && <><div className="asset-search"><Search size={17}/><input aria-label="搜索素材" placeholder="搜索素材名称…" value={query} onChange={e => setQuery(e.target.value)}/><button onClick={() => uploader.current?.click()}><Plus size={16}/>上传</button></div><div className="asset-grid">{p.nodes.filter(n => n.media && n.title.includes(query)).map(n => <button key={n.id} onClick={() => { setSelected(n.id); setModal(null); }}>{n.kind === "video" ? <video src={n.media} preload="metadata"/> : <img src={n.media} alt={n.title}/>}<span>{n.title}</span></button>)}</div><p className="config-note">素材保存在项目中；供应商返回的临时链接可能过期。请及时打开结果并另存文件。</p></>}
 {modal === "tasks" && <div className="task-list">{p.nodes.filter(n => n.status).map(n => <div key={n.id}><span className={`tool-icon ${n.kind}`}>{n.kind === "video" ? <Film size={18}/> : <ImageIcon size={18}/>}</span><span><b>{n.title}</b><small>{n.status}{n.jobId ? ` · 任务 ${n.jobId}` : ""}</small></span>{n.media && <a href={n.media} target="_blank" rel="noreferrer" className="outline">打开结果<ExternalLink size={13}/></a>}</div>)}{!p.nodes.some(n => n.status) && <p className="quiet">还没有生成记录。</p>}<p className="config-note">此处展示各节点最近一次状态。当前版本不提供完整的历史版本管理。</p></div>}
 </section></div>}
 </main>;
}
