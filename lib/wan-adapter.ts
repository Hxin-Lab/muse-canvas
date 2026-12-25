type WanInput = {
    operation: string;
    model: string;
    prompt: string;
    images?: string[];
    ratio: string;
    seconds: number;
    jobId?: string;
};
export function prepareWan(input: WanInput, base: string) {
    if(input.operation === "verify") return {url:base+"/tasks/?page_no=1&page_size=1",method:"GET",body:undefined};
    if (input.operation === "poll") {
        if (!input.jobId || !/^[-A-Za-z0-9_]{1,160}$/.test(input.jobId))
            throw Error("视频任务 ID 无效");
        return { url: base + "/tasks/" + input.jobId, method: "GET", body: undefined };
    }
    if (!["wan2.6-i2v-flash", "wan2.2-i2v-flash", "wan2.6-i2v"].includes(input.model))
        throw Error("当前万相适配支持 wan2.6-i2v-flash、wan2.2-i2v-flash、wan2.6-i2v");
    if (!["16:9", "9:16", "1:1"].includes(input.ratio) || ![5, 10].includes(input.seconds))
        throw Error("画面比例或时长不支持");
    if (typeof input.prompt !== "string" || !input.prompt.trim() || input.prompt.length > 1500)
        throw Error("万相视频描述需为 1–1500 字");
    const image = input.images?.[0];
    if (typeof image !== "string" || !/^https:\/\//.test(image))
        throw Error("万相需连接一张具有 HTTPS 地址的关键帧；本地上传图请先通过图片模型生成关键帧");
    return { url: base + "/services/aigc/video-generation/video-synthesis", method: "POST", body: { model: input.model, input: { prompt: input.prompt, img_url: image }, parameters: { resolution: "720P", duration: input.seconds, prompt_extend: true, watermark: true, ...(input.model === "wan2.6-i2v-flash" ? { audio: false } : {}) } } };
}
export function normalizeWan(data: any) { if (data.output?.task_id && !data.output?.task_status)
    return { id: data.output.task_id }; const status = data.output?.task_status; if (!status)
    throw Error("万相未返回任务状态"); if (status === "SUCCEEDED") {
    const url = data.output?.video_url;
    if (typeof url !== "string" || !url.startsWith("https://"))
        throw Error("万相未返回有效视频地址");
    return { status: "succeeded", url };
} return { id: data.output?.task_id, status: ({ PENDING: "queued", RUNNING: "running", FAILED: "failed", CANCELED: "cancelled", UNKNOWN: "expired" } as Record<string, string>)[status] || "running", error: data.output?.code || data.code }; }
