# 资料与可信范围

核对日为 2026-12-31。日期指资料发布或本次访问，不能据此推断游戏构建号。未取得当前正式服参数快照或官方 ALC 全表。仓库仅保存必要数值、自写分析与本工具截图。

## 核心资料

1. [_shiyu_，哔哩哔哩，2026-04-26](https://www.bilibili.com/video/BV1zaZFBCEcg/)。读了简介并抽查 4 分 28 秒视频的画面和内嵌字幕。简介直接列出下两项及中文整理文章。画面中引用的表不计独立重复测量。公开元数据接口返回 412，后经普通浏览器播放核对。没有连续听完音轨或取得完整中文字幕文件。
2. [エイムアシストCの人，YouTube，2024 年 1 月](https://www.youtube.com/watch?v=nANFfCC5cI0)。读了日文简介及浏览器导出的英文字幕 00:00–11:19，按八个指定时间段整理。没有逐帧重测画面运动或核对整段日文原声。作者在简介指向[关于距离的后续视频](https://www.youtube.com/watch?v=Te0bpjClJZ0)，初版距离不作为通用常数。见[分段记录](RESEARCH.md)。
3. [ChrisYooApproved，Reddit 原帖，2022-08](https://www.reddit.com/r/CompetitiveApex/comments/wvr1w8/values_for_standard_sensitivities_from_vpk_files/)。依据可读文字表复核 16 行全部字段、加速文件路径、响应曲线、三次补充说明和相关评论。作者交代了文件来源，未确定 Cutoff 含义或 ALC 一一对应关系。可信度高的是表的转录，当前版本一致性未知。[后续图表帖与作者回复，2023-02](https://www.reddit.com/r/CompetitiveApex/comments/119apcc/look_sensitivity_conversion_chart/)补充了线性 0 和经典 10，评论对死区数值有明显分歧。

[中文对照资料](https://www.bilibili.com/opus/798742898028838914)同时提及旧实测表和文件表，链接回相同的两篇 Reddit 帖子。个别对高档 Cutoff 的转述与修订表不一致，数据以修订原表为准。

## 官方确认

- [EA Help，目标补偿开关](https://help.ea.com/en/articles/apex-legends/aim-assist/)。靶场可以启用辅助瞄准，目标补偿与近战目标补偿分别设置。没有给出 A/B/C、倍率继承、滑杆端点或 Cutoff 公式。
- [EA，Breakout 更新说明，2024-02](https://www.ea.com/pl/games/apex-legends/apex-legends/news/breakout-patch-notes)。新增希尔被动的独立灵敏度，适用空手使用心跳感应时的视角转动。未提供其与普通 ADS 的换算关系。
- [EA 中文术语](https://help.ea.com/zh/articles/apex-legends/terms-guide/)与[控制器设置示例](https://help.ea.com/zh/articles/apex-legends/best-settings-pc/)用于核对高级视角控制、视线灵敏度和开镜概念。界面使用玩家易辨识的腰射、开镜等术语，未逐项核对当前中文客户端截图。

## 玩家证据及冲突

- [2025 年倍镜与双轴讨论](https://www.reddit.com/r/apexuniversity/comments/1igttyn)和[日文设置视频简介](https://www.youtube.com/watch?v=vr55sfwych4)举出按两轴基础值乘系数的例子。前者列有 ADS 1、3 的 Extra 与时间候选。这是采用基础比值的依据之一，缺少固定输入的逐帧数据。
- [2026 年玩家 ALC 配置](https://www.reddit.com/r/apexuniversity/comments/1w8e5a7)列出 ADS 35/35、加速时间 50%、延迟 5% 的组合。[EA 论坛玩家设置](https://forums.ea.com/discussions/apex-legends-general-discussion-en/re-alc-settings-sharing/5506006)列有 63/36。都不支持将 60 视为普遍的双轴下限。未将调整后的其他参数当作游戏原值。
- [PS4 设置操作记录](https://blog.livedoor.jp/remsy/archives/52354248.html)描述调整倍率到 0.1 步进的方法。交接源码允许下限 0.1、上限仅在 12 以上警告，交接文字称见过 0.4–12。这两端未获独立确认。当前保护范围不用于声明 PC、主机菜单真实范围。
- [倍率保留讨论](https://www.reddit.com/r/apexuniversity/comments/1ssm0pa)与[主机玩家讨论](https://www.reddit.com/r/ApexConsole/comments/1vo1702)均涉及关闭完整 ALC 后的影响，对其他选项是否残留存在分歧。[EA 论坛玩家报告](https://forums.ea.com/idea/apex-legends-bug-reports-en/aim-assist-bugs-found/13958519)自述 PC v3.0.2.40 仍能叠加普通与 ALC 倍镜，Extra 不受倍镜缩放，转场可能从 1 倍系数开始。发帖者随后纠正过硬件死区说法。论坛托管方与作者身份应分开看，未见 EA 正式确认这些结论。
- [小死区争议](https://www.reddit.com/r/apexuniversity/comments/126t82c)、[2% 外部阈值的设置示例](https://www.setup.gg/game/apex-legends/best-controller-settings/)和[Keymap](https://keymap.io/apex-alc-calculator/)仅供候选比较。3%、5%、16% 等口径没有统一对照条件。Keymap 的 ADS 4 数值与原表冲突。0%、2%、0 和 10 都按起点处理。

## 未采纳为参数源

[Kariya 源码](https://raw.githubusercontent.com/kaaariyaaa/Apex-Legends-Sensitivity-Converter/main/script.js)和[作者使用说明，2024-04-11](https://note.com/kaaariyaaa/n/n0564b33c596a)可读。它用水平比值及独立垂直调整，倍率检查区间 0.2–20 面向不同输入途径，不能证明菜单范围。没有依赖其代码、启动项或外部控制器调整。网站本身未能直接打开。交接提到的 SensCalc 下限 60、上限 300 没有得到可靠交叉验证。

检索公开资料和更新说明没有取得覆盖全部档位、带构建号的新表。不能由未搜到改动得出参数从未改变。数字比例、离散优化和误差分析是[本工具的数学推导](METHODOLOGY.md)，游戏层面的验证单独记录。
