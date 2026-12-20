# MakeU

[打开 MakeU 网页版](https://makeu.top/) · [备用入口](https://makeu-studio.workspace-957326.chatgpt.site/)

GitHub Pages 从本仓库的 gh-pages 分支发布，main 分支保存源码。更新时重新构建并将干净构建的 dist 内容和 .nojekyll 发布到 gh-pages 分支，保留 CNAME 文件。其他镜像请排除 CNAME。公开站在浏览器内处理照片，云端精修仅在本地服务中可用。可设置 SITE_URL 为完整站点地址后运行 npm test 验证线上版本。

免费中英文试妆与妆容诊断网站。首页采用深梅紫与玫瑰金，工作台使用白底对比视图。React、esbuild、Node.js 和 MediaPipe Face Landmarker。

## 运行

使用 Node.js 24 和 npm，在项目目录执行

```sh
npm ci
npm run dev
```

打开 http://127.0.0.1:3000 。dev 会构建一次并启动本地服务器，编辑前端后使用 npm run build 并刷新页面。可用 PORT 改端口。已构建时 npm start 可直接启动。另开终端运行 npm test，需安装 Chrome。测试用图库人像，无需付费调用。

## 功能与边界

- 使用自然光下无遮挡的单人正面照片，支持 JPEG、PNG、WebP，最大 15 MB。工作图长边最多 1440 像素。进入试妆或诊断页面开始加载模型。支持流式解压的现代浏览器会并行加载约 7.2 MB 的 gzip 分片，在可用时写入本地缓存。旧浏览器依然使用原始资源。运行 node model-test.mjs 可以模拟断网重试及缓存复用。
- 本地 AI 使用人脸关键点。基于照片局部色彩、明暗和比例的规则选择六款妆容之一，Canvas 按面部位置绘制效果。诊断给出底妆、眉、眼、腮红、唇和修容的分区建议。光线、姿势、发丝和肤色均可能影响结果。仅供试色参考，无法准确分离原有化妆品和自然肤色。
- 拖动中线对比、放大局部、调整强度和分区开关，保存完整 JPEG。浏览器仅持久化语言与收藏编号。切换页面会卸载工作照片。
- 趋势库为 2026 年 12 月人工整理，非实时抓取。参考 Who What Wear 的[眼妆](https://www.whowhatwear.com/beauty/makeup/winter-eyeshadow-trends-2026)和[腮红](https://www.whowhatwear.com/beauty/makeup/winter-2026-blush-trends)报道。妆容参数在 app/engine.js，分类在 app/page.js。人像为 AI 生成的风格参考。
- [MediaPipe 模型文件来源](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task)。运行库许可见 public/mediapipe-license.txt。

## 可选云端精修

MiniMax 国内站运行 `npm run minimax`，国际站运行 `npm run minimax -- --global`。按提示在本机终端输入新密钥并回车，输入不显示，不写入文件。打开 http://127.0.0.1:3010 ，选择云端模式，选图并确认后发送，或切换到本机模式。关闭终端结束服务。

也可为服务器配置 MINIMAX_API_KEY，优先于 OpenAI。默认国内站，MINIMAX_REGION=global 使用国际站。MiniMax-M3.1-Flash 读取工作照片并给出建议，MiniMax-H3-Image 参考同一张照片生成妆效。可分别用 MINIMAX_VISION_MODEL 和 MINIMAX_IMAGE_MODEL 指定兼容模型。两次请求可能分别计费。照片会发送至所选服务商，生成可能改变五官和构图。图像失败时仍显示已返回的建议。运行 `node cloud-test.mjs` 做离线接口测试，测试不调用付费服务。

使用 OpenAI 时，在启动服务器前通过私密环境配置 OPENAI_API_KEY，重启并刷新。不要把密钥提交到 Git。可用 VISION_MODEL、IMAGE_MODEL 覆盖默认的 gpt-4.1-mini 和 gpt-image-1.5。模型权限及费用由 API 账户决定。未配置时隐藏精修入口。

在结果页底部单独确认后，OpenAI 模式下服务端将工作照片发给 OpenAI，先调用 Responses 获取建议，再调用 Images Edits 生成独立精修图。精修不使用本地滑块参数，可能改变局部细节。服务端不写入照片文件，第三方数据处理以服务商条款为准。云端调用尚未使用付费凭据实测。

服务只监听本机回环地址。dist 可单独用于静态托管本地试妆版，需从站点根路径提供文件并设置正确的 WASM MIME。云端接口仅为本机使用设计，公开提供付费调用前需添加访问控制和额度限制。

## 离线与同一 Wi-Fi 试用

运行 npm run offline，使用支持 DecompressionStream 的现代浏览器打开 offline/MakeU.html。单文件内含模型、图片和运行程序，仅本地处理。部分手机文件预览器不执行 JavaScript。可在可信 Wi-Fi 下运行 node lan.mjs 电脑的局域网IPv4地址，手机浏览器打开终端显示的临时网址。一小时后自动关闭，仅提供静态页面。局域网 HTTP 无传输加密，不建议在公共网络使用。无需修改防火墙或开启路由器端口转发。

## Render 免费试用后端

使用 render.yaml 创建单个 Free 实例。只在 Render 的环境变量中填写 MINIMAX_API_KEY 和独立随机的 MAKEU_ACCESS_CODE（至少 16 位 ASCII，不能是 API 密钥）。请勿将二者写入代码、前端或日志。通过 /health 后将 MAKEU_PUBLIC_ENDPOINT 设为已核实的服务 HTTPS 地址加 /api/makeup，再运行 npm run build 并发布 dist，保留 gh-pages 的 CNAME。只有 makeu.top 会使用这个远端地址。

后端仅转发照片，不写入磁盘。试用限制为同时 1 个请求、两次至少间隔 30 秒、每个 UTC 日最多 10 次。计数在进程内，重启会清空，不能作为硬性费用上限。正式运营前请核实套餐授权、持久化配额及照片处理政策。node backend-test.mjs 使用模拟数据验证访问控制与限流。
