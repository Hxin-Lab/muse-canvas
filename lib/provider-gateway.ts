import { prepareWan, normalizeWan } from "./wan-adapter";
const allowed = new Set(["ark.cn-beijing.volces.com", "api.deepseek.com", "api.siliconflow.cn", "dashscope.aliyuncs.com", "maas.qianwenaiapi.com"]);
export function providerBase(value: unknown, extra = "") { if (typeof value !== "string")
    throw Error("请填写 API Base URL"); const url = new URL(value); const hosts = new Set([...allowed, ...extra.split(",").map(h => h.trim()).filter(Boolean)]); const ali = /^[a-zA-Z0-9-]+\.cn-beijing\.maas\.aliyuncs\.com$/.test(url.hostname); if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || (url.port && url.port !== "443") || (!hosts.has(url.hostname) && !ali))
    throw Error("该 API 域名未允许，请使用支持的供应商或由部署者扩展配置"); if (!/^\/[a-zA-Z0-9/_-]*$/.test(url.pathname))
    throw Error("API 路径无效"); return url.href.replace(/\/$/, ""); }
function safeMedia(value: unknown) { return typeof value === "string" && value.length <= 3000000 && /^(https:\/\/[^\s]+|data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+)$/.test(value); }
type Input = {
    operation: string;
    base: string;
    model: string;
    prompt: string;
    images: string[];
    ratio: string;
    seconds: number;
    jobId?: string;
};
export function prepareRequest(input: Input, extra = "") { const base = providerBase(input.base, extra); if ((input.operation === "video" || input.operation === "poll" || input.operation === "verify") && (new URL(base).hostname === "dashscope.aliyuncs.com" || new URL(base).hostname === "maas.qianwenaiapi.com" || new URL(base).hostname.endsWith(".cn-beijing.maas.aliyuncs.com")))
    return prepareWan(input, base); const ark = new URL(base).hostname === "ark.cn-beijing.volces.com"; const { operation, model, prompt, ratio, seconds } = input; const images = Array.isArray(input.images) ? input.images : []; if (images.length > 4 || images.some(x => !safeMedia(x)))
    throw Error("参考图片格式不支持"); if (!["16:9", "9:16", "1:1"].includes(ratio) || ![5, 10].includes(seconds))
    throw Error("画面比例或时长不支持"); if (operation === "poll") {
    if (!ark || typeof input.jobId !== "string" || !/^[-A-Za-z0-9_]{1,160}$/.test(input.jobId))
        throw Error("视频任务 ID 无效");
    return { url: `${base}/contents/generations/tasks/${input.jobId}`, method: "GET", body: undefined };
} if (typeof model !== "string" || !model.trim() || model.length > 200 || typeof prompt !== "string" || !prompt.trim() || prompt.length > 16000)
    throw Error("请填写模型 ID 和创作描述（最多 16000 字）"); let path: string, body: Record<string, unknown>; if (operation === "script") {
    path = "/chat/completions";
    body = { model, messages: [{ role: "system", content: "你是短片编剧。根据用户故事输出中文分镜，每个镜头为一个段落，包含景别、画面、运镜、时长，控制在六个镜头以内。" }, { role: "user", content: prompt }], max_tokens: 1600 };
}
else if (operation === "image") {
    if (images.length && !ark)
        throw Error("该接口的参考生图尚未适配，请使用火山方舟或移除图片连线");
    path = "/images/generations";
    body = { model, prompt, n: 1, size: ark ? ({ "16:9": "2560x1440", "9:16": "1440x2560", "1:1": "2048x2048" }[ratio]) : ({ "16:9": "1536x1024", "9:16": "1024x1536", "1:1": "1024x1024" }[ratio]), ...(ark ? { response_format: "url", watermark: true, ...(images.length ? { image: images.length === 1 ? images[0] : images } : {}) } : {}) };
    if (ark)
        delete body.n;
}
else if (operation === "video") {
    if (!ark)
        throw Error("视频接口当前适配火山方舟 Seedance，其他协议需增加适配器");
    path = "/contents/generations/tasks";
    body = { model, content: [{ type: "text", text: prompt }, ...(images.length ? [{ type: "image_url", image_url: { url: images[0] }, role: "first_frame" }] : [])], ratio, duration: seconds, resolution: "720p", watermark: true };
}
else
    throw Error("操作不支持"); return { url: base + path, method: "POST", body }; }
export function normalizeResult(operation: string, data: any) { if(operation === "verify") return { verified: true }; if ((operation === "video" || operation === "poll") && data.output)
    return normalizeWan(data); if (operation === "script") {
    const text = data.choices?.[0]?.message?.content;
    if (typeof text !== "string" || !text.trim())
        throw Error("供应商未返回可用文本");
    return { text };
} if (operation === "image") {
    const image = data.data?.[0];
    const url = image?.url || (typeof image?.b64_json === "string" ? `data:image/png;base64,${image.b64_json}` : null);
    if (!safeMedia(url))
        throw Error("供应商未返回受支持的图片结果");
    return { url };
} if (operation === "video") {
    if (typeof data.id !== "string" || !/^[-A-Za-z0-9_]{1,160}$/.test(data.id))
        throw Error("供应商未返回视频任务 ID");
    return { id: data.id };
} if (operation === "poll") {
    if (data.status === "succeeded" && (!safeMedia(data.content?.video_url) || !data.content.video_url.startsWith("https://")))
        throw Error("视频任务未返回有效地址");
    return { status: data.status, url: data.content?.video_url, error: typeof data.error?.code === "string" ? data.error.code : undefined };
} throw Error("操作不支持"); }
