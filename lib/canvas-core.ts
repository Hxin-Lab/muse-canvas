export type Kind = "script" | "image" | "video" | "reference" | "note";
export type Item = {
    id: string;
    kind: Kind;
    title: string;
    x: number;
    y: number;
    prompt: string;
    media?: string;
    output?: string;
    status?: string;
    jobId?: string;
    ratio: string;
    seconds: number;
};
export type Edge = {
    from: string;
    to: string;
};
export type Project = {
    version: 1;
    title: string;
    nodes: Item[];
    edges: Edge[];
    spent: number;
    budget: number;
};
export type Provider = {
    base: string;
    model: string;
    key: string;
    price: number;
};
export const PHOTO = "https://images.unsplash.com/photo-1519608487953-e999c86e7455?auto=format&fit=crop&w=1000&q=85";
export const PHOTO2 = "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1000&q=85";
export const labels: Record<Kind, string> = { script: "剧本", image: "关键帧", video: "视频镜头", reference: "参考素材", note: "灵感便签" };
export function initialProject(): Project {
    return { version: 1, title: "山海之间 · 一场远行", spent: 0, budget: 50, nodes: [
            { id: "story", kind: "script", title: "故事，从这里开始", x: 50, y: 100, prompt: "一位独自旅行的人，在日落前翻过山脊。云海漫过群山，远处的光，像一封未寄出的信。\n\n主题：出发，是为了再次遇见自己。\n风格：自然光、电影感、克制叙事。", ratio: "16:9", seconds: 5 },
            { id: "ref", kind: "reference", title: "视觉参考 · 山与暮色", x: 50, y: 470, prompt: "暮色、山脉、青蓝色调；仅作为氛围参考。", media: PHOTO, ratio: "16:9", seconds: 5 },
            { id: "frame1", kind: "image", title: "镜头 01 · 越过山脊", x: 450, y: 100, prompt: "远景，一位背包旅人站在群山的山脊上，日落的最后一道光照亮侧脸。青蓝色的云海，温暖的天际线，35mm 电影摄影，自然光，细腻胶片颗粒。", media: PHOTO2, status: "示例素材", ratio: "16:9", seconds: 5 },
            { id: "frame2", kind: "image", title: "镜头 02 · 等风来", x: 450, y: 470, prompt: "极远景，暮色中的群山层层延伸，天光从深蓝渐变为暖橙。微风拂过草地，孤独而自由，电影构图，与镜头一保持统一色调。", media: PHOTO, status: "示例素材", ratio: "16:9", seconds: 5 },
            { id: "clip", kind: "video", title: "实测片段 · 山海之间", x: 850, y: 245, prompt: "镜头缓慢向前推进，保持山体与人物形态稳定，远处云海轻轻流动，衣角随风微动。自然、平稳、克制的电影运镜。", media: "/samples/mountain-5s.mp4", status:"实测视频", ratio: "16:9", seconds: 5 }
        ], edges: [{ from: "story", to: "frame1" }, { from: "ref", to: "frame1" }, { from: "ref", to: "frame2" }, { from: "frame1", to: "clip" }] };
}
export function canConnect(nodes: Item[], edges: Edge[], from: string, to: string) { if (from === to || !nodes.some(n => n.id === from) || !nodes.some(n => n.id === to) || edges.some(e => e.from === from && e.to === to))
    return false; const seen = new Set<string>(); const visit = (id: string): boolean => { if (id === from)
    return true; if (seen.has(id))
    return false; seen.add(id); return edges.filter(e => e.from === id).some(e => visit(e.to)); }; return !visit(to); }
export function parseProject(raw: unknown): Project { const p = raw as Project; if (!p || p.version !== 1 || typeof p.title !== "string" || !Array.isArray(p.nodes) || !Array.isArray(p.edges) || p.nodes.length > 200 || p.edges.length > 1000 || !Number.isFinite(p.spent) || p.spent < 0 || !Number.isFinite(p.budget) || p.budget < 0)
    throw Error("不是有效的幕思项目文件"); const ids = new Set<string>(); for (const n of p.nodes) {
    if (!n || typeof n.id !== "string" || ids.has(n.id) || !Object.hasOwn(labels, n.kind) || typeof n.title !== "string" || typeof n.prompt !== "string" || !Number.isFinite(n.x) || !Number.isFinite(n.y) || Math.abs(n.x) > 100000 || Math.abs(n.y) > 100000 || !["16:9", "9:16", "1:1"].includes(n.ratio) || ![5, 10].includes(n.seconds))
        throw Error("项目节点数据无效");
    ids.add(n.id);
    if (n.media && !/^(https:\/\/|data:image\/(png|jpeg|webp);base64,)/.test(n.media) && !/^\/samples\/[a-zA-Z0-9_-]+\.mp4$/.test(n.media))
        throw Error("素材地址不受支持");
    if (n.media && n.media.length > 3000000)
        throw Error("素材过大");
    if (n.status === "生成中" || n.status === "排队中")
        n.status = "任务中断，可查询";
} const edges: Edge[] = []; for (const e of p.edges) {
    if (!e || !canConnect(p.nodes, edges, e.from, e.to))
        throw Error("项目连线无效或存在循环");
    edges.push(e);
} return { ...p, edges }; }
export const defaults: Record<"script" | "image" | "video", Provider> = { script: { base: "https://api.deepseek.com/v1", model: "deepseek-chat", key: "", price: 0 }, image: { base: "https://ark.cn-beijing.volces.com/api/v3", model: "", key: "", price: 0.2 }, video: { base: "https://maas.qianwenaiapi.com/api/v1", model: "wan2.6-i2v-flash", key: "", price: .15 } };
export function cost(n: Item, c: Provider) { return n.kind === "video" ? c.price * n.seconds : c.price; }
