# OpenAri

Human by nature. Agent by design.

这是运行在浏览器内的个人介绍工作台。域名规划为 `openari.262144.top`。无需账户、数据库、模型、Gateway 或服务器命令接口。项目独立于 Microsoft 和 OpenClaw。

## 本地运行

使用 Node.js 22.12+ 和 npm，在包含 package.json 的目录执行以下命令。

```sh
npm install
npm run dev
```

打开终端显示的本地地址。生产检查和预览使用以下命令。

```sh
node check.mjs
npm run check
npm run build
npm run preview
```

构建会先执行 TypeScript 检查。生产目录为 dist，需通过 HTTP 访问。CI 可用 npm ci 安装锁定版本。项目使用 Vite 7、React 19 和 TypeScript。

安装 Google Chrome 后运行 `npm test`，Playwright 会使用 4173 端口预览已有构建。运行前请先构建并释放端口。测试覆盖终端补全、跨文件导航、分屏、偏好恢复、移动端抽屉和终端。截图写入 test-results。更新公开清单时同步更新 check.mjs 中的数量断言。

## 阅读和操作

- 首次访问以预览模式打开 IDENTITY.md。通过上方 Raw、Preview 和分屏按钮切换视图。在源码区聚焦后按 Cmd/Ctrl + F 使用 Monaco 查找。
- Cmd/Ctrl + P 快速打开文件，Cmd/Ctrl + Shift + P 或标题栏搜索框打开命令面板。Cmd/Ctrl + Shift + F 搜索工作区，Cmd/Ctrl + B 切换侧栏，Cmd/Ctrl 加反引号切换终端，Esc 退出浮层。部分浏览器会保留快捷键，可使用相应按钮。
- 标签栏右侧省略号内可以复制、下载或复制文件链接。剪贴板需要 HTTPS 或 localhost。示例链接为 `/?file=skills%2Fmusic%2FSKILL.md`。
- 拖动侧栏右边缘或终端上边缘调整大小。手机通过左上角菜单选文件，底部 AriShell 切换终端。设置中可重置布局、切换主题或更改语言。标题栏的 EN / 中文 按钮可同步切换界面与 Markdown 内容；语言偏好保存在本地，新访客默认根据浏览器语言选择。Raw、Preview、搜索、复制、下载与 AriShell cat 均使用所选语言。
- AriShell 支持 help、whoami、ls、tree、cat、cd、pwd、clear、history、neofetch、version、open。上下键回看历史，Tab 补全，Ctrl+C 取消输入。示例为 cd skills，再执行 open music/SKILL.md。根目录为 /，不支持管道、脚本或系统命令。

## 内容与架构

按 2026-12-14 查阅的 OpenClaw main 工作区规范制作静态展示，未绑定可执行的 Agent 版本。参考 [工作区源码](https://github.com/openclaw/openclaw/blob/main/src/agents/workspace.ts)、[目录说明](https://docs.openclaw.ai/concepts/agent-workspace)、[身份模板](https://docs.openclaw.ai/reference/templates/IDENTITY) 和 [技能说明](https://docs.openclaw.ai/tools/skills)。界面参考 [VS Code Workbench](https://code.visualstudio.com/docs/getstarted/userinterface)。

- workspace/ 中的 IDENTITY.md 的 Name 字段提供显示名，保留 OpenClaw 的 Name、Creature、Vibe、Emoji、Avatar 五个字段。头像使用工作区相对路径 `avatars/petal.jpg`；`prepare-avatar.mjs` 在开发与构建前准备本地资源并复制到 public/avatars/。如网络不可用，可手动放置 JPEG 到 workspace/avatars/petal.jpg 后重新构建。SOUL.md 管理价值观，AGENTS.md 管理交流原则，USER.md 面向访问者，TOOLS.md 记录工具，HEARTBEAT.md 记录近况，MEMORY.md 记录公开经历。缺失资料用“待编辑”表示。
- 日期记录使用 memory/YYYY-MM-DD.md。初始日期文件仅为占位。成长时间线索引 src/growth.json 初始为空。发布时按新到旧添加对象，每项含 date、version 和 path，path 指向已经审核的日期文件。事件和更新说明写在对应 Markdown 中。版本号由本人指定，界面 main 为视觉标识，不读取 Git 历史。
- 技能存放于 skills/目录名/SKILL.md，保留 YAML 前置区的 name 与单行 description，name 对应目录名。预览隐藏前置区，源码和下载保留原文。
- 中文原稿位于 workspace/，英文译本维护于 src/content.en.json，键与原有虚拟文件路径一致。修改中文后应同步维护英文译本并重新构建发布；sudo 目前只编辑中文原稿，打开草稿时自动切换为中文。翻译不自动生成。
- src/fs.ts 的 import.meta.glob 是明确的公开文件清单。新增文件须审核后加入清单。Explorer、搜索、Monaco、react-markdown 和 xterm.js 共用这一份数据。禁止将私人工作区、密钥和未经审核的日志放入仓库。public/ 内容全部直传，限公开资源。
- src/main.tsx 管理视图与快捷键，Zustand 在 localStorage 的 openari.v1 保存偏好。src/Raw.tsx 延迟加载 Monaco 和本地 Worker。src/Shell.tsx 仅解释内置命令，历史随终端销毁。src/style.css 管理主题及触屏布局。public/ari.svg 和 night.svg 是本站图形资源。
- 修改内容后重新构建并发布。任何打包的内容均可被访问者读取，界面隐藏无法保护隐私。

## Cloudflare Pages

选择一种发布方式。发布前检查生成目录及所有公开资料。

1. [直接上传](https://developers.cloudflare.com/pages/get-started/direct-upload/) 时在 Workers & Pages 中选择创建 Pages 项目并上传静态资源。上传 dist 目录或以 index.html 为根的 OpenAri-pages.zip。勿上传源码包。
2. [Git 集成](https://developers.cloudflare.com/pages/configuration/git-integration/) 时连接自己的仓库，项目根指向 package.json 所在目录，生产分支选实际分支，构建命令填 npm run build，输出目录填 dist。设置 NODE_VERSION 为 22.22.1。参考 [构建配置](https://developers.cloudflare.com/pages/configuration/build-configuration/)。
3. 在生成的 pages.dev 地址验证主页、独立链接、Raw 模式和终端。若更新异常，可在部署记录中切回之前验证过的版本。
4. 仅在域名所有者授权后，在 Pages 项目 Custom domains 中添加 openari.262144.top，按控制台提示核对 DNS 和证书。不要覆盖现有记录。详见 [自定义域名](https://developers.cloudflare.com/pages/configuration/custom-domains/)。

第三方组件许可见各依赖的 LICENSE。[Codicons](https://github.com/microsoft/vscode-codicons) 图标由 Microsoft 提供，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。

## sudo 站主编辑

本站采用静态 Pages 外壳，生产环境在打开页面时从 AriSupernatural/OpenAri 的 main 分支同步白名单中的 Markdown。GitHub Raw 无法连接时尝试 GitHub Contents API，离线或读取失败则保留构建快照。GitHub 缓存可能使访客延迟几分钟看到更新。删除敏感信息时还应清理 Git 历史并更新构建快照。代码和新增路径仍需重新部署。

1. 只在可信的 https://openari.pages.dev 上使用。打开 AriShell，输入 `sudo login`。在 [GitHub 设置](https://github.com/settings/personal-access-tokens/new) 创建短期 fine-grained token，仅选 OpenAri，授予 Contents 读写。令牌仅粘贴到弹出的密码框，切勿输入命令、聊天或提交到仓库。该令牌具备仓库内容写权限，请妥善保护并在使用后按需撤销。
2. 通过 GitHub API 校验账号 ID 与仓库权限。输入 `sudo edit IDENTITY.md`，在 Monaco 源码区编辑并检查预览。或输入 `sudo append HEARTBEAT.md 今天的动态` 建立追加草稿。每次只编辑一个文件。
3. 输入 `sudo save` 或点 Publish，确认后用原文件 SHA 提交到 main。若版本冲突，请复制草稿、取消并重新打开，合并后再发布。使用 `sudo cancel` 放弃草稿。
4. 使用 `sudo logout` 清除本页凭据。登录状态和草稿只保存在内存中。刷新会丢弃未保存内容。登录不会开启系统 Shell。访问控制由 GitHub 对仓库的实际权限执行，前端的账号校验只限制本站入口。不要给访客仓库写权限。

运行 `node sudo-check.mjs` 检查模拟 API 的身份、路径、保存及冲突处理。部署时保留 public/_headers。
