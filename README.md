# Apex Sensitivity Converter

Web-based Controller Sensitivity Utility

面向 Apex Legends 手柄玩家的离线灵敏度转换器。中文 / English。当前为私有预览版。非官方项目，与 Respawn Entertainment 及 Electronic Arts 无关。

**[单文件体验版](standalone/Apex-Sensitivity-Converter-Preview.html)** · [界面对照](docs/COMPARISON.md) · [计算方法](docs/METHODOLOGY.md) · [资料来源](docs/SOURCES.md)

下载原始 HTML 文件后双击即可使用。浏览器只需支持现代 JavaScript 与原生对话框。本工具不会读写游戏、主动联网、收集数据或保存倍镜数字。仅尝试在本地记住语言选择。

## 使用

- **档位转换**。选择当前与目标开镜灵敏度（1–8），按水平优先、垂直优先或横竖折中计算。交换只交换档位。
- **ALC 转换**。独立选择腰射、开镜（8×8）、线性或经典及视角死区。右侧先填基础设置，再按列从上到下填腰射与开镜。小、大死区需在自己的手柄上校准。
- 两页共享输入，档位各自保留。任选一行输入，或从某行粘贴空格分隔的多个系数。Tab 切换输入，方向键切换分组。空白没有系数。使用默认 1.0 会覆盖全部八行，全部清空也作用于两页。
- 输入的是高级视角控制中的各倍镜系数。只用数字档位时可以主动填 1.0。普通独立倍镜使用不同档位时按镜分别选择实际 ADS 档。关闭完整 ALC 后是否保留倍率应先在自己的平台确认。
- 结果只拟合同镜基础速度。预览采用 2022 年社区表，按 0.1 步进输出，计算范围 0.1–12.0。游戏真实端点、额外转速与时间映射、希尔被动和满杆表现仍需实测。不会根据辅助瞄准开关增减灵敏度。

## 生成图片 / Generate Image

- 档位页至少填写一个系数，点「生成图片」后选择腰射、响应曲线和视角死区。默认备份当前配置，也可以切换到转换后配置或转换对比。补充字段仅在本页暂存，不参与换算。
- ALC 页直接使用当前选项，支持原始数字档位和完整 ALC 参数。未填倍镜显示「—」，小、大死区的数值需实测。非法输入请先更正。
- 普通及对比图为 1080 × 1350，完整 ALC 为 1080 × 1920。预览和下载共用同一份本地 PNG，单文件断网可用。手机可尝试长按保存。仅在浏览器支持文件分享时显示分享按钮，由用户选择接收方。

## 开发与验证

使用 Node.js 24 与 npm。网页没有运行时依赖。构建使用 esbuild，浏览器验收使用 Playwright Core 和已安装的 Chrome 或 Edge。

~~~sh
npm ci
npm run dev
npm test
npm run build
npm run test:browser
~~~

- 开发地址为 http://localhost:8123，仅监听本机回环地址。只提供页面、样式和模块。可直接运行 node scripts/dev.mjs。
- npm test 不依赖打包器。npm run build 从同一份源码生成字节相同的 dist/index.html 和 standalone/Apex-Sensitivity-Converter-Preview.html。仅 dist 用于未来静态托管。
- 浏览器验收默认使用 Chrome，在 PowerShell 中可用 `$env:BROWSER_CHANNEL='msedge'` 选择 Edge。截图写入 .work/screens。演示数据只由测试脚本输入。
- 图片测试生成的 PNG 和预览截图位于 .work/examples。仅保留 GitHub Pages 手动工作流，当前未启用部署。

## 文档

[交接和验收](HANDOVER.md) · [研究记录](docs/RESEARCH.md) · [靶场验证](docs/RANGE-TEST.md) · [空白记录表](docs/range-template.csv) · [MIT](LICENSE)
