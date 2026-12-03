# 勇闯无人区的四年后，这里已经没有位置了

2026 年 12 月 · 个人使用复盘

今天是2026年12月5日，2022年11月30日，ChatGPT正式发布，2022年12月5日，我在tb用19.9元买了一个ChatGPT账号，从此开始了我的大语言模型使用之旅。

> 当天还存档了使用的简单测试
>
> ![bd5e07d1c83b83a01e1008d14afc0542](E:\Documents\Chenshengm.github.io\posts\images\claude\bd5e07d1c83b83a01e1008d14afc0542.jpg)
>
> 那时候正在上数据结构课，顺手问了他一个树的问题：
>
> ![fb51bec99980931ed82f8d45ffd7ccd1](E:\Documents\Chenshengm.github.io\posts\images\claude\fb51bec99980931ed82f8d45ffd7ccd1.jpg)
>
> 能写出来像代码的东西，但是很快就被截断了，或者说只是一个空空的框架。但是我当时写这样的代码就要花费几个小时的时间，而它只需要几分钟，我已经很震撼了。
>
> 对于latex等的支持就更差了，这是前端渲染没跟上(?) 当时的上下文好短啊，想要回答一个问题，必须要说很多遍“继续”！
>
> ![b4d4df27ad8b6fe9dc27022c6589e352](E:\Documents\Chenshengm.github.io\posts\images\claude\b4d4df27ad8b6fe9dc27022c6589e352.jpg)
>
> 当时只有chat，没有harness，但是我已经看到了很远...我提了这样一个问题：
>
> ![7fe23c93b35851e3c0ad7c712772aa30](E:\Documents\Chenshengm.github.io\posts\images\claude\7fe23c93b35851e3c0ad7c712772aa30.jpg)
>
> agent?! RSI?!
>
> ![a7d9d33d0a5592f8eeda5abd4b9a02c4](E:\Documents\Chenshengm.github.io\posts\images\claude\a7d9d33d0a5592f8eeda5abd4b9a02c4.jpg)
>
> 这句话...就连chatgpt也不能想到，仅仅几年后他就会成为大家身边最熟悉编程的朋友和专业人士。

之前看到一个笑话，说不敢想wuyifan出狱之后会有多绝望，因为他连豆包都没用过。如果一个2022年就与世隔绝的人，到今天突然回到社会，会不会就像命运石之门里第一次跳到另一个时间线一样茫然？这四年，在人工智能领域的变化、突破，远远超过了从1956年这个词发明开始，至少五十多年的发展。对于人工智能来讲，这是最好的时代，越来越多的人开始重视AI，拥抱AI，将资源投入AI。对于我来讲，我很幸运能作为第一批享受、面对、并且创造这些人工智能的人，在本人使用ChatGPT四周年，也是Claude账号安全使用一个月之际，我想分享一下从“勇闯无人区”，到“这里已经没有位置了”的变革间，我的一些LLM及Agent使用心得。本文由我和ChatGPT和Claude共同完成。

---

## 要做第一批吃螃蟹的人

（这里可能没什么干货，主要讲的是我自己的使用经历）

我很早就注册了chatgpt，在此之前也有一些人工智能助手比如说微软小冰、siri等，和它们相比，chatgpt的输出更长了，更专业了，而且它不是只针对当前指令干活，而是可以参考历史信息，也会拒绝有风险的回答（不过后来大家就发现可以进行提示词攻击了，早期的gpt还是很容易被攻击的）。

chatgpt之后，第一个出来的国产模型是文心一言，我也第一时间参与了抢先测评。这个公司总给我一种开局一手好牌打得稀烂的感觉，它很早就开始研究大语言模型了，却很快的落后于时代。当年，文心一言相比chatgpt最大的亮点是多模态，就是可以生成图片，所以我也非常激动的尝试了一下其文生图功能：

《星之卡比》可以看出来训练数据里有卡比的影子，不过可能当时的架构是先文字理解再控制生图，文字理解的时候模型没法理解这个“星”是何物。

![f4b12a3f0ff843fb79e1eab2739846b2](E:\Documents\Chenshengm.github.io\posts\images\claude\f4b12a3f0ff843fb79e1eab2739846b2.jpg)

这个就更离奇一些，直接无法理解了，试了三遍，都是随机生图，模型摆烂了（）

![3b030d47bdb2cb053be8a0f6dfac557a](E:\Documents\Chenshengm.github.io\posts\images\claude\3b030d47bdb2cb053be8a0f6dfac557a.jpg)

文心一言的安全防御还仅仅是检索词语黑名单，但是白色丝袜为什么不行！

![9e8ac9574a9db2dc1af54f218b303291](E:\Documents\Chenshengm.github.io\posts\images\claude\9e8ac9574a9db2dc1af54f218b303291.jpg)

2023 年 3 月 15 日，claude正式发布，作为一个什么都要尝尝鲜的人，我也注册了一个账号（当初的claude甚至可以用中国手机号注册，现在已经开始反人类了），这个具体的聊天记录我没有存档

## 1. 把浏览器、终端和项目目录安排好

我的电脑是 Windows，Linux 环境用 WSL2 Ubuntu。最初参考过朋友的 Windows 原生方案，他给 Claude Code 单独设配置目录、代理和启动脚本。我最后用的是另一套实现：Windows 负责快捷方式和项目文件，Ubuntu 运行 Firefox 和 Claude Code，两个应用分别用 bubblewrap 建自己的文件系统视图和网络环境。这一点决定了朋友的盘符、启动脚本和端口不能原样照抄。

| 平时要做的事 | 我打开的入口 | 进去之后 |
| --- | --- | --- |
| 聊天、查看订阅、完成网页授权 | 隔离 Firefox | 使用一个能持久保存登录状态的 Firefox 配置文件 |
| 写代码、处理素材、继续上次工作 | Claude Code 隔离终端 | 先进入项目对应的 Bash，再运行 `claude` 或 `claude --resume` |
| 首次登录或重新登录 CLI | Claude Code 隔离登录 | 使用与日常终端相同的 CLI 配置，授权页交给专用 Firefox 打开 |

### 网页端：一个能每天用的 Firefox

Firefox 的程序、配置和启动器放在 Ubuntu 的 `~/.local/share/claude-isolated/`。启动器把程序映射到沙箱里的 `/opt/firefox`，把持久配置映射到 `/home/browser/profile`，通过 WSLg 的 Wayland 套接字把窗口显示在 Windows 桌面。这样，重开还是自己的标签页和登录状态。桌面快捷方式再点一次，会先尝试把现有窗口叫回来。

我在 Firefox 里选英文界面，用 Fcitx5 的小鹤双拼输入中文。界面语言和输入法是两件事。要让双拼在每次打开时都可用，需要在这个浏览器自己的 D-Bus 会话里启动 Fcitx5，设好 `GTK_IM_MODULE=fcitx`，并把默认方案设为双拼、小鹤布局。在网页输入框里试打比看任务栏的输入法图标更准。我这里 `nihc` 能打出「你好」，`Ctrl+Space` 可以切换。

**浏览器跟随 Clash Verge 当前的路由。** 它先连接自己沙箱内的 `127.0.0.1:7890`，再由 Unix 套接字把流量交给沙箱外的 WSL 转发组件，最终接到 Windows 上 Verge 的 mixed port。迁移时应读取新电脑当前监听的端口。Windows 的「系统代理」开关和 Verge 进程本身也是两回事：关掉前者时，只要 Verge 和转发仍在工作，这条显式配置的链路就可以继续用。我的检查方式是在浏览器里实际打开 HTTPS 页面，必要时再用 [IPPure](https://ippure.com/en/) 核对公开出口。

### Claude Code：让项目比安装目录更容易搬

我给 CLI 单独留了 `~/.local/share/claude-code-isolated/`。沙箱里，官方 Linux 可执行文件在 `/opt/claude/claude`，`HOME=/home/claude`，`CLAUDE_CONFIG_DIR=/home/claude/profile`。登录入口和日常入口必须指向同一个 profile，否则就会出现「昨天已经登录，今天打开又像第一次用」的情况。[Claude Code 设置文档](https://code.claude.com/docs/en/settings)

项目放在 E 盘。Windows 启动器先解析选中的目录，再用 `wslpath` 转成 Linux 路径，最后把它挂到沙箱里固定的 `/workspace`。我做歌曲 MV 时，MP3、细分歌词、MIDI 和参考视频都放在项目目录里。这样大素材能留在 E 盘，移动工作文件也用不着搬整个 Ubuntu。

下面这两段分别在不同的终端执行。先在 **Windows PowerShell** 中进入启动器目录，指定一个项目：

```powershell
.\Start.cmd --project "E:\Claude-Projects\nina_mv"
```

新窗口会显示 `isolated:/workspace$`。这时已经在 **Bash** 里，直接运行：

```bash
pwd                 # /workspace，此处就是 nina_mv
claude              # 开始工作
# 退出 Claude 回到同一个 shell 后：
claude --resume     # 继续已有会话
```

如果从默认快捷方式启动，挂载的是整个 `E:\Claude-Projects`，这时要先 `cd /workspace/nina_mv`。我更喜欢直接挂单个项目：同一个 `pwd` 就能说清楚这次 Claude 看到的根目录。关闭 Claude 会回到 Bash；关闭终端窗口则会结束这次 shell。

**CLI 最终用的是单独的固定出口。** 和浏览器一样，沙箱里的程序访问本地 `7890`。不同之处在下一跳：CLI 的套接字连接 WSL 外层的专用 Mihomo，再走我自己的 Azure 节点。早期我试过让 CLI 也跟随 Verge，后来把这条链路简化了。在浏览器里切换节点，可以验证网页端的变化；要知道 CLI 走哪里，得在 CLI 的沙箱里测。

### 可以直接交给本机 agent 的迁移提示词

我把可复用的启动代码分成两个目录。`Claude-Privacy` 里，`Launch-Isolated.ps1` 管 Windows 窗口，`Follow-Verge.py` 管转发，`linux/launch.py`、`linux/inside.py` 和 `linux/user.js` 管沙箱、输入法和浏览器设置。`Claude-CLI-Isolated` 里，`Start.cmd`、`Login.cmd` 对应桌面入口，`Launch.py` 解析项目路径，`linux/launcher.py` 建立沙箱，`linux/inside.py` 启动 Bash 或 CLI。朋友拿到脚本后，先让 agent 顺着入口读一遍，比复制整个安装目录省事。

下面这段可以独立复制。有旧机的脱敏启动脚本，就填上源码目录；只有这篇文章，也可以按相同的目录关系从头实现。

```text
请在本机实际搭建两套入口并完成验收。目标机为 [Windows 版本]，WSL 发行版为 [名称]，项目根目录为 [目录]，桌面代理为 [Clash Verge 或其他]。可参考的启动器源码在 [路径／无]。浏览器跟随桌面代理，CLI 使用 [我已配置的固定出口／跟随桌面代理]。显示语言、时区和输入法采用 [我的偏好]。

1. 先探测 WSL 用户和 HOME、WSLg、bubblewrap、Windows Terminal、Python、Node、Verge 监听端口、项目盘挂载及现有快捷方式。解析真实路径，处理 Windows 用户名和目录名中的空格。记录要改的文件，给已有文件做可恢复的备份。

2. 网页端使用独立 Firefox 程序、持久 HOME 和 profile。用 bubblewrap 创建私有 PID、网络、IPC 和文件系统视图，只读映射运行库、证书、字体、Firefox 程序和 Wayland 显示套接字。启动私有 D-Bus；如果选了小鹤双拼，将 Fcitx5 和拼音组件装到发行版，在该会话内启动并设为默认。在 Windows 桌面生成启动入口。重复启动要区分已有可见窗口、正在启动、进程残留但窗口已丢失三种状态。

3. CLI 使用官方 Linux 程序、独立 HOME 和持久的 CLAUDE_CONFIG_DIR。把选中的 Windows 项目目录解析后读写挂到 /workspace，以它作为 Bash 的起始目录。生成日常 shell、登录、验证三个入口，前两者使用同一配置。支持启动后运行 claude、退出后再次运行、以及 claude --resume。登录链接经一个只接受预期官方 HTTPS 授权地址的独立通道交给专用 Firefox。

4. 浏览器和 CLI 各有自己的网络命名空间。应用只连各自的回环代理，经各自的 Unix 套接字交给沙箱外的转发进程。浏览器一侧接到宿主 Verge 已检测到的端口；CLI 按我选择的出口搭建。WSL 使用 NAT 时，要从 WSL 一侧实际验证到 Windows 的路径。固定出口的节点信息从我指定的本机私有配置读取，桥接密钥按新机器生成。启动检查使用真实代理握手和 HTTPS 请求，转发中断后应能恢复。

5. 用一个空白测试项目从桌面入口验收。检查 Firefox 重开后的配置、输入中文、手动点击的时间戳；检查 shell 的 pwd、项目读写、claude --version 和退出后能否重启。在两个环境中分别测 HTTPS 和出口；临时中断各自的转发，确认断开时请求失败、恢复后成功。登录由我在本机官方页面完成，完成后用 claude auth status 核对。交付实际启动命令、目录映射、两条网络路径、各项实测结果和回滚命令。尚未测到的项目单独注明。

```

## 2. 用 Azure 学生额度建自己的节点

我参考了 Amiya 的书桌的 [Azure 学生服务器教程](https://blog.sayori.org/posts/azure-students-100-credit-guide/)。教程用日本区，我的订阅允许部署的地区里有 `malaysiawest`，我选了马来西亚。我的配置单是 **B2ats_v2、Ubuntu 24.04 LTS x64 Gen2、64 GiB P6 Premium SSD LRS**，网络按公网 IPv4 和 IPv6 双栈规划，SSH 用公钥。想复用这份配置，先用自己的订阅查区域策略，再查该区的 SKU 和 vCPU 配额；三者都满足，门户里才有机会出现想要的组合。

我最初纠结的是「学生权益怎么还显示价格」。后来按四项拆账就好懂了：计算、磁盘、公网地址、出站流量。每项先看有没有对应的免费用量，再看超出部分如何从赠金扣。即使 VM 已解除分配，保留的磁盘和部分地址仍可能计费。[Azure for Students](https://azure.microsoft.com/en-us/free/students/) · [微软的 VM 状态与计费说明](https://learn.microsoft.com/azure/virtual-machines/states-billing)

**给 agent**：用 PowerShell 7 和 Azure CLI 检查我的学生订阅、允许地区、SKU、配额和剩余权益。按每月预计运行小时列出上述四项费用和待确认项，给我看完再创建。部署后验证 SSH 公钥登录及双栈地址，交付资源组、VM、磁盘、网卡、公网地址、安全组和清理顺序。公网 SSH 只对我指定的来源开放。

## 3. 注册时，我先看账号能不能找回来

我更愿意用自己长期掌握的 Google 账号。换手机之后，恢复邮箱还能不能收信，二次验证和备用恢复方式还在不在，这些比账号注册了多少年更实际。遇到短信验证，我按页面要求用自己能长期控制的号码。[Claude 手机验证说明](https://support.claude.com/en/articles/8287232-verify-your-phone-number)

**给 agent**：按官方帮助给我一份注册前自查表，把邮箱登录、短信验证、身份验证分开。列出每一步要由我本人准备的东西，以及出错时该查的帮助页。

## 4. 第一周用真实任务决定要不要订阅

我先轻量用了大约一周，每天花一点时间写作、整理资料。后来准备做歌曲 MV，有一个很具体的需求：网页上讨论画面故事，CLI 在项目里直接处理素材。两个入口各有用处，我才觉得订 Pro 值得。免费账号能登录网页时，我也遇过 CLI 用不了；遇到这一步，先看当前套餐支持什么，再决定要不要花钱排环境问题。

**给 agent**：我常做 [任务类型]。请选三个真实任务，安排成每天最多 15 分钟的试用计划。按当前套餐可用的功能测试，记下产物能否直接用、需要改多久、是否撞到额度。一周后用记录帮我判断是否值得升级。

## 5. 订 Pro 和做身份验证是两步

我当时走的是官方 iOS App 内购，用 Apple 礼品卡兑换的余额支付。准备订的时候，我会先看购买页上的本地价格、续费周期和扣费方，再决定充多少余额。不同账户能用哪些付款方式，要以自己看到的结账页为准。[Claude Pro 说明](https://support.claude.com/en/articles/8325606-what-is-the-pro-plan) · [Apple 账户余额适用范围](https://support.apple.com/en-us/118245)

升级时我遇到了 KYC。最容易犹豫的是 country 这个字段。我那一步问的是**证件签发国家**，所以我选了中国，提交的是本人护照带照片的个人资料页。如果页面问的是实际所在地，那就是另一个问题，要按该字段的含义填写。[Claude 官方身份验证说明](https://support.claude.com/en/articles/14328960-identity-verification-on-claude)

**给 agent**：订阅前帮我比较网页与 iOS 购买页要核对的项目，包括价格、续费和取消入口。遇到身份验证时，我会手抄字段名和已脱敏的报错，请帮我解释字段含义、查官方帮助；付款和证件提交由我完成。

## 踩过的几个坑

| 当时看到什么 | 后来怎么定位、怎么改 |
| --- | --- |
| 在 `isolated:/workspace$` 里敲 `.\Start.cmd`，报 command not found | 我已经在 Bash 里了。这里直接运行 `claude`；Windows 启动脚本只在外面用。 |
| 双击后图标消失，窗口过几秒才来 | 启动器先同步代理、检查 HTTPS，再启动 WSLg 窗口。还有一次是 PowerShell 等待整个子进程树，把常驻桥接进程也等进去了。改为只等同步程序本身退出。 |
| 用了一阵窗口消失，再开只说「环境忙」 | WSLg 重连后，Firefox 还占着 profile 锁，Windows 已找不到窗口。恢复逻辑先找窗口，只处理确认属于该浏览器的残留进程，其他 WSL 工作可以继续。 |
| 网页报 `PR_END_OF_FILE_ERROR`，或编码终端突然断连 | 先在出问题的那一侧测代理握手，再测 HTTPS。以前桥接进程断掉，旧端口还显示已连接。给桥接增加监督重启，之后在同一个 shell 中断开、恢复转发，再验证请求。 |
| OAuth 一直显示 “Too soon. Wait, then press again.” | 在本地测试页手动点击也复现了负时间戳。我的 WSLg 1.0.65 用系统日期时间标记鼠标事件，Firefox 159 的 Wayland 路径按单调时钟解释。给隔离 Firefox 加 GTK 输入时间转换后，复测 **251 个事件、5 次测试点击，负时间戳为 0**。换机器先跑同一测试，再决定是否需要这个模块。 |

## 最后，把适用范围和防护边界说清楚

- **地区和账号。** 文中的「用满一个月」是我的个人经历。服务资格按本人实际使用所在地和官方条款判断。云主机地区、节点出口、界面语言、时区以及 IPPure 的分类都不能证明使用资格或预测账号风控。试用一周是为了判断产品价值，不是注册或订阅的必要步骤。[Anthropic 支持地区](https://www.anthropic.com/legal/supported-regions)
- **文件和权限。** 独立 profile 解决数据分开放置，bubblewrap 的挂载和权限才决定程序能读写什么。CLI 能修改整个已挂载的项目；我的浏览器脚本还可选挂载项目根目录，复用时按实际文件选择需求决定是否开启、是否只读。保持 Claude Code 默认权限提示，先用测试项目验证范围。
- **网络和费用。** 浏览器会跟随 Verge 的实际分流规则，其中可能有 DIRECT；CLI 的固定节点也需要自行维护。一次出口检查只能说明该次请求的路径。选云资源时以自己的区域、免费权益和账单为准，固定节点、静态公网地址、免费用量是三件不同的事。
- **隐私和分享。** 给迁移 agent 的授权范围是程序、配置模板和指定工作文件，账户凭据在新环境重新生成。对外只分享源码、配置模板和脱敏结果。Firefox profile、CLI 登录目录、完整 OAuth 链接或授权码、Cookie、API key、节点凭据、SSH 私钥、礼品卡码和证件照片都留在本人设备。账号找回、验证或申诉走官方渠道。给 agent 看字段名和报错就够了。

这个月我最想留下的是那个小小的鼠标测试页。后来再看到「点了没反应」，我有了一个能在本地重复的实验；以后换电脑，也有办法知道究竟搬成功了什么。
