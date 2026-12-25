import { getChatGPTUser } from "../../chatgpt-auth";
import { normalizeResult, prepareRequest } from "../../../lib/provider-gateway";
export async function POST(req: Request) {
    const response = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
    if (!await getChatGPTUser())
        return response({ error: "请先登录后使用真实 API" }, 401);
    const origin = req.headers.get("origin");
    if (origin && origin !== new URL(req.url).origin)
        return response({ error: "不允许跨站调用" }, 403);
    const key = req.headers.get("x-provider-key");
    if (!key || key.length > 1000 || /[\r\n]/.test(key))
        return response({ error: "请填写有效 API Key" }, 400);
    let input, prepared;
    try {
        const reader = req.body?.getReader();
        if (!reader)
            throw Error("请求为空");
        let size = 0;
        const chunks: Uint8Array[] = [];
        while (true) {
            const { value, done } = await reader.read();
            if (done)
                break;
            size += value.length;
            if (size > 9000000) {
                await reader.cancel();
                return response({ error: "请求素材过大" }, 413);
            }
            chunks.push(value);
        }
        const bytes = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) {
            bytes.set(chunk, offset);
            offset += chunk.length;
        }
        input = JSON.parse(new TextDecoder().decode(bytes));
        prepared = prepareRequest(input, process.env.MUSE_ALLOWED_API_HOSTS || "");
    }
    catch (e) {
        return response({ error: (e as Error).message }, 400);
    }
    try {
        const upstream = await fetch(prepared.url, { method: prepared.method, headers: { "Authorization": `Bearer ${key}`, "Content-Type": "application/json", ...(input.operation === "video" && (prepared.url.includes("aliyuncs.com") || prepared.url.includes("maas.qianwenaiapi.com")) ? { "X-DashScope-Async": "enable" } : {}) }, ...(prepared.body ? { body: JSON.stringify(prepared.body) } : {}), redirect: "error", signal: AbortSignal.timeout(140000) });
        if (!upstream.ok) {
            await upstream.body?.cancel();
            return response({ error: `供应商返回 HTTP ${upstream.status}，请检查模型权限、额度与参数` }, 502);
        }
        const data = await upstream.json();
        return response(normalizeResult(input.operation, data));
    }
    catch {
        return response({ error: "供应商请求未正常结束，请在供应商控制台核对任务和账单后再操作" }, 502);
    }
}
