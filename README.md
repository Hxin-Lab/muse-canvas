# 幕思 MUSE · AI 短片创作画布

个人创作 MVP，参考 LibTV 的无限画布与工作流组织，以及即梦的参考图创作思路。系统本身不加收模型转售费用，模型费用由你的服务商收取；部署平台的资源和流量费用依其套餐。

## 启动

需要 Node.js 22.13 以上。双击项目中的 `启动幕思.cmd`；或在项目目录执行 `npm run dev`。首次本地使用真实 API 前，访问 http://127.0.0.1:5173/signin-with-chatgpt?return_to=/ 进入开发用的模拟登录，再配置密钥。当前项目已经安装依赖。重新安装时先执行 `npm install`。

示例画布的视频节点附带已实际生成的 5 秒万相 Flash 成片，保存于 `public/samples/mountain-5s.mp4`。本次实测供应商返回 SUCCEEDED，720P、5 秒、audio=false。若浏览器保存了旧的演示项目，可先导出自己的项目备份，然后清理此站点的浏览器存储以重新载入初始示例；不要清理尚未备份的项目。

## 创作步骤

1. 先使用免费演示模式试用。演示模式只返回预设文字与摄影素材，不调用真实模型、不生成真实视频。
2. 写剧本，或配置文本 API 生成剧本。按段落拆成分镜，逐个补充画面描述。
3. 在 API 接入中配置图片模型。火山方舟 Seedream 支持文生图与参考生图；已允许的其他 OpenAI 格式图片服务可用于文生图，具体参数能力依模型而异。
4. 点击上游节点右侧端口，再点击下游左侧端口连线。输入节点的文字成为上下文；图像节点和参考素材的图片成为视觉参考。点击连线可删除；循环连线被拒绝。
5. 检查关键帧，再接入视频 API，选择真实模式逐个生成。万相采用首帧图生视频，必须连接具有 HTTPS 地址的关键帧；720P，5 秒或 10 秒。Seedance 使用火山方舟异步视频协议，支持文生视频和首帧生视频。
6. 视频任务会轮询约五分钟。暂停查询不会取消供应商的生成或计费；可点击继续查询。结果链接可能过期，请及时打开保存。

## 模型配置

文本可配置 DeepSeek：Base URL `https://api.deepseek.com/v1`，模型 ID 以官方控制台为准。模型名称可编辑。单次文本预算需要用自己的平均输入输出量折算后填写。

视频选择器提供：

- `wan2.6-i2v-flash`：720P 无声，北京地域参考 ¥0.15/秒。
- `wan2.2-i2v-flash`：720P 无声，北京地域参考 ¥0.20/秒。
- `wan2.6-i2v`：720P 有声，北京地域参考 ¥0.60/秒。
- 自定义 Seedance 完整模型 ID / Endpoint ID：填写火山方舟的 Base URL 和对应 API Key，手动填写每秒预估费用。

万相默认接入用户选定的千问AI平台，地址为 `https://maas.qianwenaiapi.com/api/v1`，默认 `wan2.6-i2v-flash`，720P、无声、5 秒，参考 ¥0.75/次。也保留旧的阿里云 `https://dashscope.aliyuncs.com/api/v1` 和北京业务空间地址支持，但账号、地址和密钥需匹配。价格参考查询日期为 2026-11-28，以服务商控制台及实际账单为准。

API 配置中的“检测连接”只 GET 任务查询接口，不生成视频、不产生模型生成费用，不回传供应商的历史任务内容。检查通过不代表视频模型权限、可用余额或生成效果已经验证。千问平台当前文档说明按量付费 Key 为 `sk-ws-` 或早期的 `sk-`；请勿与 Token Plan 套餐 Key 和专用地址混用。

## 数据、密钥与预算

项目自动保存到当前浏览器 localStorage，可导入导出 JSON。文件最多 10MB，参考图片支持 PNG/JPG/WebP、单张不超过 2MB。没有云端项目数据库和跨设备同步。

API Key 仅保存在当前页面 React 内存，刷新后清除，不写入 localStorage、导出的项目或源码。实际调用时经同源服务端转发给你配置的供应商。密钥不要发到聊天里。线上 API 要求登录；本地开发使用 starter 提供的本地模拟身份。

后端限制 HTTPS 与供应商域名，禁用重定向，不回显供应商原始错误以免泄露凭据。默认允许火山方舟、DeepSeek、硅基流动及阿里云北京业务空间。部署者可通过服务端环境变量 `MUSE_ALLOWED_API_HOSTS` 扩展精确域名（英文逗号分隔）；新增供应商若协议不同，需要增加适配器。不要把不可信或内网地址加入允许列表。

预算为浏览器本地估算，提交前拦截，不是供应商账户的硬扣费上限。提交时记入预估，即使请求异常也不自动扣回；请核对供应商账单。应用不自动重试收费提交。撤销/重做保留最新已提交估算，导入备份可能恢复较早数值。

## 当前范围与验证

支持画布平移缩放、节点拖动/复制/删除、连线、撤销重做、参考图导入、剧本拆分、单节点生成、异步视频进度查询、分镜预览、素材库与项目保存。

尚未包含多人协作、工作流批量执行、成片合成、音轨时间线、局部重绘、蒙版抠图、精修图层、完整生成历史和云端素材持久化。视频最终剪辑可先在剪映完成。未配置有效服务商密钥前，真实生成效果和供应商兼容性尚未实测。

`node --test tests/core.test.mjs` 验证数据导入、图连线、域名限制、参考图片传递、Seedance 与万相请求及结果转换。`npx tsc --noEmit --incremental false` 做类型检查；`npm run build` 构建 Cloudflare Worker。

## 官方参考

- https://www.liblib.tv/
- https://jimeng.jianying.com/
- https://api-docs.deepseek.com/
- https://help.aliyun.com/zh/model-studio/model-pricing
- https://help.aliyun.com/en/model-studio/image-to-video-guide
- https://docs.volcengine.com/docs/ark/create-video-generation-task-api
- https://docs.volcengine.com/docs/ark/model-pricing

示例摄影来自 Unsplash，明确标为示例；字体使用 Noto Sans SC / Space Grotesk，网络不可用时回退系统字体。


## 公开仓库说明

本仓库保留源代码及公开演示资产，不包含本地密钥、项目运行记录或生成输出目录。
