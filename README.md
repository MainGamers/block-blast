# 方块消除 · Block Blast

把每组 3 个方块拖入 9×9 棋盘。填满整行、整列或任意一个 3×3 分区即可消除。剩余方块都无处可放时，本局结束。

[MainGamers](https://www.maingamers.com/) 的独立 Web 游戏，使用 Vue 3、TypeScript、Vite 和 Tailwind CSS。游戏标识为 `block-blast`，支持 11 种界面语言。

## 本地运行

安装 Node.js 22.12 或更高版本，在仓库根目录执行以下命令。

```sh
npm install
npm run dev
```

在 Vite 输出的地址后加上 `#mock=1&locale=zh`，例如 [打开中文模拟环境](http://localhost:5173/#mock=1&locale=zh)。切换英文可将 `locale` 改为 `en`。模拟宿主仅在开发模式启用，不写入正式数据。

可在本地模拟环境直接试玩，正式成绩需要通过平台登录后提交。

运行 `npm test` 检查游戏规则和状态变化。

## 项目结构

- `src/Game.vue` 是游戏入口。
- `main.ts` 负责加载语言和挂载游戏，`host.ts` 连接宿主。
- `ui/` 提供独立构建的界面组件和平台适配。
- `locales/` 存放游戏内翻译，`public/manifest.json` 声明版本、语言和平台能力。
- `sdk/` 包含当前协议的本地副本、打包工具和草稿上传脚本。

## 构建与预览

在本地 `.env.production.local` 中设置 `VITE_GAME_HOSTS`，值为允许嵌入游戏的主站和后台完整来源，用英文逗号分隔，不带路径或尾斜杠。默认只允许 `https://www.maingamers.com`。该变量会写入客户端，请勿在其中填写密钥。

```sh
npm run build
```

构建会生成 `dist/` 和 `game.zip`。正式包需要在平台 iframe 中完成握手。上传时选择根目录的 `game.zip`，每次发行前递增 `public/manifest.json` 中的 `version`。构建产物不提交到 Git。

## GitHub Actions

在仓库的 `draft` 环境配置变量 `GAME_ADMIN_ORIGIN`、`GAME_ID`、`VITE_GAME_HOSTS` 和按需设置的 `GAME_LIMIT_MIB`。`GAME_ID` 使用后台游戏记录 ID。将单款游戏专用上传令牌保存为环境密钥 `GAME_UPLOAD_TOKEN`。

手动运行「构建游戏草稿」工作流只会上传候选包。校验通过后，由管理员在后台预览、确认和发布。
