# Apex Sensitivity Converter

**[在线使用 →](https://rainyestate.github.io/apex-sensitivity-converter/)**

一个轻量、开源的 Apex Legends 手柄灵敏度转换工具，支持各倍镜系数转换、
ALC 参数生成和灵敏度图片分享。免费、无需安装、无需注册、无后端服务器，
全部计算在浏览器本地完成。[English](README.md) / 简体中文。

![档位转换](docs/screenshots/levels-zh-1440.png)

## 功能

- **档位转换**：在游戏全部灵敏度档位（1–8）之间转换各倍镜开镜系数，
  腰射与开镜灵敏度可独立选择。
- **ALC 转换**：根据当前预设生成完整的 Advanced Look Controls 参数，
  按游戏内菜单顺序排列。
- **三种模式**：水平优先、垂直优先、横竖折中（横竖速度无法总是同时保持）。
- **全部倍镜**：1x/机瞄、2x、3x、4x、6x、8x、10x 与希尔被动，
  一次批量转换，只填自己用的倍镜即可。
- **灵敏度图片分享**：将当前配置、转换后配置、转换对比或完整 ALC 参数
  导出为 PNG 图片，本地生成。
- **中英文切换**，适配桌面与手机，加载后可离线使用。无追踪、不收集数据。

![ALC 转换](docs/screenshots/alc-zh-1440.png)

## 使用方法

1. 打开[在线工具](https://rainyestate.github.io/apex-sensitivity-converter/)。
2. 选择当前与目标灵敏度档位。
3. 填入各倍镜系数（高级视角控制 → 自定义开镜控制），结果按游戏 0.1 步进即时计算。
4. 复制结果或生成灵敏度图片，再照着在游戏里设置。

ALC 转换切换到 ALC 页，选择腰射/开镜档位、响应曲线与视角死区，
按建议参数从上往下填写即可。

离线单文件版附在每个 [Release](https://github.com/RainyEstate/apex-sensitivity-converter/releases)
中，仓库 `standalone/` 目录也有，下载 HTML 后用浏览器打开即可。

## 本地运行

需要 Node.js 24 与 npm，网页本身无运行时依赖。

```bash
npm ci
npm run dev     # http://localhost:8123
npm test
npm run build   # 生成 dist/index.html 与单文件版
```

## 计算原理

预设档位是参数组合（基础水平/垂直速度、额外转速、加速时间），不是简单倍数——
1 档到 2 档水平速度是 60/35 倍，不是 2 倍。转换器基于社区 VPK 拆包的预设参数，
保持有效转速（基础速度 × 倍镜系数）不变。完整数学原理、证据等级与已知局限见
[docs/METHODOLOGY.md](docs/METHODOLOGY.md)、[docs/SOURCES.md](docs/SOURCES.md)、
[docs/RESEARCH.md](docs/RESEARCH.md)。

## 参考资料及致谢

本项目建立在社区研究之上，特别感谢：

- _shiyu_ — [apex辅助瞄准的原理解析，43 41 42bug以及alc在辅瞄上有何不同](https://www.bilibili.com/video/BV1zaZFBCEcg/)（Bilibili）
- エイムアシストCの人（@amanacchan）— [数字感度のエイムアシストCの秘密がついに判明！！](https://www.youtube.com/watch?v=nANFfCC5cI0)（YouTube）
- u/ChrisYooApproved — [Values for standard sensitivities from VPK files](https://www.reddit.com/r/CompetitiveApex/comments/wvr1w8/values_for_standard_sensitivities_from_vpk_files/)（Reddit）

以上为社区研究成果，并非 EA 或 Respawn 官方确认的数据。转换结果在 0.1 步进
允许范围内尽量保持基础转速一致；额外转速、加速行为与辅助瞄准手感在游戏中
仍可能有差异，详见计算方法文档。

## 开源协议

[MIT](LICENSE) © 2026 RainyEstate。协议仅覆盖本项目代码，不包含 EA、Respawn
的商标与游戏素材。

非官方粉丝工具，与 Respawn Entertainment、Electronic Arts 无关。
