# MORE SURE 维护指南

日常内容管理走 /admin。先确认变更影响的系列、模板和验收场景。保留工作区已有修改。未经明确要求，不发布网站、不覆盖客户数据、不重新导入原片。

线上是独立 VPS。vps/server.mjs 和 vps/login.mjs 负责账号登录，vps/storage.mjs 使用 SQLite 和磁盘，复用 worker 业务逻辑。部署路径见 README。不要覆盖持久化目录或把管理员凭据放进项目和交付包。

- 前台从 /api/site 读取已发布的系列。src/seed.js 仅用于首次初始化和固定的 Winter 影片。修改种子不会更新已有数据库。原有编号文件仍被影片使用，切勿重排。scripts/photos.mjs 会按文件顺序重编号。
- src/content.js 管理图片路径和系列校验。作品、章节、照片各有独立 ID，精选通过 chapterId 跳转。焦点属于单次引用。模板变动同时检查 src/Editorial.jsx、src/web.css、src/admin/ChapterEditor.jsx 和发布校验。影片共用组件和 src/styles.css。
- src/admin/Admin.jsx 负责系列与版本，ChapterEditor.jsx 负责选图、排序和裁切，files.js 负责上传及导出。草稿、已发布版本和首页选择彼此独立。保留保存冲突检查与退出提示。
- worker/index.js 在服务端校验身份和操作，worker/store.js 的 D1 事务管理发布、版本与公开文件索引。worker/media.js 处理 R2。不得把本地登录入口打包进 Worker。变更表结构时追加 drizzle 迁移，保留既有文件。
- 使用 Node 22。依次运行 npm ci、npm run build、npm test、npm run test:browser 和 git diff --check。浏览器测试使用隔离的临时 D1/R2。需要手动试写时用 CMS_EPHEMERAL=1 npm run dev。禁止用客户站点做写入测试。
- 验收原秋冬系列的三章、15 张精选、键盘和触摸导航、声音、大图和明信片。新增内容需验证保存不公开、电脑与手机预览、发布、切换首页、恢复为草稿、下架和备份。修改共用排版时检查 npm run render -- 0 193 561 1489。完整渲染会重新生成本地配乐，请在隔离副本执行。
