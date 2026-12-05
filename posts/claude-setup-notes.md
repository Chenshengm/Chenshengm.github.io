# claude从注册到使用纯干货心得

12月5日是本人使用claude一个月纪念。这是我封了五个号，并询问了许多人，准备近一个月，集大成智慧总结出的经验。本文主要使用Codex撰写，并提供了让agent一键部署的提示词。

![Claude 使用心得总览：Q 版井芹仁菜分别展示纯净且固定的 IP、浏览器与终端及登录的隔离环境，以及订阅时的 KYC 身份验证和礼品卡支付。](images/claude/claude-use-overview.webp)

## 自建固定IP节点

我用 Azure 学生包自建节点，在 Clash Verge 里选用这个节点，作为各个隔离环境共用的固定出口。节点搭好后，我再从日常使用的隔离环境里做检测。

我参考了 Amiya 的书桌的 [Azure 学生服务器教程](https://blog.sayori.org/posts/azure-students-100-credit-guide/)。教程用日本区，自己需要看一下账号分配的允许地区可能不同。我的订阅允许部署的地区里有 `malaysiawest`，我选了马来西亚。我的配置单是 **B2ats_v2、Ubuntu 24.04 LTS x64 Gen2、64 GiB P6 Premium SSD LRS**，网络按公网 IPv4 和 IPv6 双栈规划，SSH 用公钥。想复用这份配置，先用自己的订阅查区域策略，再查该区的 SKU 和 vCPU 配额；三者都满足，门户里才有机会出现想要的组合。

我最初纠结的是「学生权益怎么还显示价格」。后来按四项拆账就好懂了：计算、磁盘、公网地址、出站流量。每项先看有没有对应的免费用量，再看超出部分如何从赠金扣（Azure 新用户有100刀赠金）。即使 VM 已解除分配，保留的磁盘和部分地址仍可能计费。[Azure for Students](https://azure.microsoft.com/en-us/free/students/) · [微软的 VM 状态与计费说明](https://learn.microsoft.com/azure/virtual-machines/states-billing)

**给 agent的提示词**：

```text
1. 用 PowerShell 7 安装 Azure CLI，登录 Azure for Students，检查允许部署的地区、配额和免费服务。
2. 在允许的地区中，依次考虑日本、新加坡、印度、香港、马来西亚。列出预计费用，等我确认后再创建 VM。
3. 使用 B2ats_v2、Ubuntu 24.04 LTS x64 Gen2 和 64 GiB P6 Premium_LRS 磁盘。配置双栈网络、公网 IPv4 和 IPv6、SSH 公钥与 TCP 22。
4. 验证 SSH 连接，给出地址、连接命令和资源清单。
```



## 隔离环境建设

我的电脑是 Windows，Linux 环境用 WSL2 Ubuntu。我的实现是：Windows 负责快捷方式和项目文件，Ubuntu 运行 Firefox 和 Claude Code，两个应用分别用 bubblewrap 建自己的文件系统视图和网络环境。

**三个入口共用一个网络出口。** 隔离 Firefox、Claude Code 隔离终端和隔离登录的所有对外连接，都必须经过 Windows 上的 Clash Verge，并由当前选定的同一节点转发。登录时，CLI 发起请求、Firefox 打开授权页，两端都适用这条规则。如果节点或转发链路不可用，外部请求应当失败，等连接恢复后再重试。

| 平时要做的事                   | 我打开的入口         | 进去之后                                                    |
| ------------------------------ | -------------------- | ----------------------------------------------------------- |
| 聊天、查看订阅、完成网页授权   | 隔离 Firefox         | 使用一个能持久保存登录状态的 Firefox 配置文件               |
| 写代码、处理素材、继续上次工作 | Claude Code 隔离终端 | 先进入项目对应的 Bash，再运行 `claude` 或 `claude --resume` |
| 首次登录或重新登录 CLI         | Claude Code 隔离登录 | 使用与日常终端相同的 CLI 配置，授权页交给专用 Firefox 打开  |

### 隔离网页端

Firefox 的程序、配置和启动器放在 Ubuntu 的 `~/.local/share/claude-isolated/`。启动器把程序映射到沙箱里的 `/opt/firefox`，把持久配置映射到 `/home/browser/profile`，通过 WSLg 的 Wayland 套接字把窗口显示在 Windows 桌面。这样，重开还是自己的标签页和登录状态。桌面快捷方式再点一次，会先尝试把现有窗口叫回来。

#### 中文输入

我认为，和claude使用中文交互，是不会影响封号的。所以我配置了我自己常用的中文输入法。

我在 Firefox 里选英文界面，用 Fcitx5 的小鹤双拼输入中文。界面语言和输入法是两件事。要让双拼在每次打开时都可用，需要在这个浏览器自己的 D-Bus 会话里启动 Fcitx5，设好 `GTK_IM_MODULE=fcitx`，并把默认方案设为双拼、小鹤布局。

#### 浏览器网络

**隔离 Firefox 通过 Clash Verge 选定的节点联网。** 它先连接自己沙箱内的 `127.0.0.1:7890`，再由 Unix 套接字把流量交给沙箱外的 WSL 转发组件，最终接到 Windows 上 Verge 的 mixed port。迁移时应读取新电脑当前监听的端口。Windows 的「系统代理」开关和 Verge 进程本身也是两回事：关掉前者时，只要 Verge 和转发仍在工作，这条显式配置的链路就可以继续用。我会先在隔离 Firefox 里实际打开一个 HTTPS 页面，确认这条路能走通。

#### 在隔离 Firefox 里做 IPPure 检测

当时搭隔离环境时，我从桌面快捷方式打开专用 Firefox，在这个窗口里跑了 [IPPure 的环境检测](https://ippure.com/claude)。看检测结果才发现，除了网络出口，页面还能读到这个浏览器的时区、语言和区域格式。我当时用隔离 Firefox 实际走的 Clash Verge 节点地区作参照，给这个环境选了当地时区和日期、数字等区域格式，再到检测页核对。Firefox 的界面语言和中文输入法按自己的使用习惯单独配置。

未使用隔离环境：

![IPPure 环境检测记录，评分 93，列出了时区、浏览器语言和区域设置等项目](images/claude/image-20261204220222075.png)

使用隔离环境后：

![另一次 IPPure 环境检测记录，评分 22](images/claude/image-20261204220109115.png)

### 隔离 Claude Code

这套环境用下来，我觉得最省事的是把登录配置和项目文件分开。登录入口和日常终端共用同一个持久配置目录（`CLAUDE_CONFIG_DIR`），换项目时只换工作目录。遇到「昨天已经登录，今天打开又像第一次用」的情况，我会先看两个入口实际读的是不是同一份配置。

项目文件可以留在 Windows 原来的位置。启动器用 `wslpath` 转换路径，再把选中的目录挂到沙箱里的 `/workspace`。我更喜欢一次只挂一个项目，这样打开 Bash 就在项目根目录。如果挂载的是几个项目共用的父目录，就先进入对应的子目录，再启动 Claude Code。

比如从 **Windows PowerShell** 进入启动器所在目录，把下面的示例路径换成实际项目路径：

```powershell
.\Start.cmd --project "D:\Projects\example"
```

新窗口打开后就进入了 **Bash**。用 `pwd` 确认当前目录，运行 `claude` 开始工作。退出 Claude 后会回到 Bash，下次在同一项目目录运行 `claude --resume`，就能选择之前的会话继续。

浏览器和 CLI 共用 Clash Verge 里选定的节点，但各自到 Verge 的转发要分别验收。我会从隔离终端和隔离 Firefox 访问同一个 HTTPS 测试地址，再对照 Verge 的连接记录，确认两次请求实际都走了选定节点。代理端口能连上，只说明请求到了 Verge，还得看它最终命中了哪条路由。

### 可以直接交给本机 agent 的迁移提示词

桌面上有三个入口。平时聊天用「隔离 Firefox」，写代码用「Claude Code 隔离终端」，只有首次授权或登录过期时才用「Claude Code 隔离登录」。下面三段可以分别复制，直接让本机 agent 动手。

#### 1. 隔离环境 · Firefox

```text
请在这台 Windows 电脑上搭建可从桌面打开的隔离 Firefox，完成安装、配置和实测。自行探测当前 Windows 用户、WSL2 发行版、WSLg、桌面路径和代理配置。有多个发行版时，优先复用已有浏览器启动器所在的发行版，其次选已安装的 Ubuntu。若找到 Claude-Privacy，先读 Launch-Isolated.ps1 和 linux/launch.py，再沿用现有安装目录；全新安装用 ~/.local/share/claude-isolated/。其余常规选项沿用本机设置，无需逐项询问。

用 bubblewrap 为 Firefox 建立独立的文件系统视图和网络命名空间，为它分配专用 HOME 和持久 profile，通过 WSLg 显示窗口。配置中文输入法。所有对外连接必须经 Windows 上的 Clash Verge，并走其中选定的节点。读取 Verge 的实际监听地址和端口，从隔离 Firefox 发起 HTTPS 请求，在 Verge 的连接记录里核对最终节点。为该沙箱禁用直连回退；临时断开该沙箱的转发，确认新的外部请求失败，恢复后重试。

创建或更新桌面的「隔离 Firefox」快捷方式。再点一次时唤回已有窗口；正在启动时等待同一个窗口。实际从快捷方式打开 HTTPS 页面，保存一个测试书签，关闭并重开，确认书签还在。

验收时先记录隔离 Firefox 这次连接实际走的 Clash Verge 节点及其地区，再从同一窗口打开 https://ippure.com/claude。把浏览器报告的时区和区域格式与该节点地区并列核对，记录是否一致。浏览器语言单独记录。完全退出 Firefox，再用同一快捷方式重开，复查配置是否持久生效。交付快捷方式位置、profile 路径、实际启动命令，以及各项设置的预期值、实测值和复查结果。
```

#### 2. 隔离终端 · Claude Code

```text
请在本机搭建「Claude Code 隔离终端」，让我能从 Windows 打开指定项目，在 WSL2 的 Bash 中使用 Claude Code。自行识别 WSL 用户、发行版和项目目录。优先沿用 Claude-CLI-Isolated 中 Start.cmd、Launch.py 和 linux/launcher.py 的配置；没有现成配置时使用已安装的 Ubuntu，把启动器放到 ~/.local/share/claude-code-isolated/。默认项目优先用已有快捷方式指向的目录，其次用当前 Git 项目；两者都没有就创建一个空白工作目录。按这个顺序直接实施。

使用官方 Linux 版 Claude Code。用 bubblewrap 建立沙箱，将选中的 Windows 目录用 wslpath 解析后读写挂载到 /workspace，启动 Bash 时就进入这里。设置专用 HOME=/home/claude 和持久的 CLAUDE_CONFIG_DIR=/home/claude/profile。整个终端沙箱的对外流量都必须经 Windows 上的 Clash Verge，走与隔离 Firefox 相同的选定节点，覆盖 Bash、Claude Code 和它们启动的子进程。为该沙箱禁用直连回退。从 Bash 发起 HTTPS 请求，在 Verge 的连接记录里核对实际节点，再临时断开该沙箱的转发，确认新的外部请求失败，恢复后重试。

创建或更新桌面快捷方式和支持 --project 参数的 Start.cmd。用一个路径中带空格的临时项目实际启动，核对 pwd、项目文件的双向读写和 claude --version。已有登录和历史会话时，再验证运行 claude、退出回到同一 Bash、运行 claude --resume。交付启动命令、项目和配置目录的映射，以及实测结果。
```

#### 3. 隔离登录 · Claude Code 授权

```text
请在本机搭建「Claude Code 隔离登录」桌面入口，让我授权一次后，日常隔离终端也能使用这个登录状态。自行定位 Claude-CLI-Isolated 的启动器和专用 Firefox 入口，读取实际配置。若某个入口尚未搭建，先按本文对应提示词补齐依赖；若单独收到这段提示词，就在已安装的 WSL2 Ubuntu 中建立缺少的入口：CLI 使用专用持久配置，Firefox 使用专用持久 profile。

创建或更新 Login.cmd 和桌面快捷方式。让 Login.cmd 调用日常终端的同一个沙箱启动器，只把启动动作改为官方 CLI 登录流程。两个入口共用同一发行版、Linux 用户、HOME、CLAUDE_CONFIG_DIR、宿主配置目录和网络配置。登录 CLI 和专用 Firefox 的所有对外连接都必须经 Windows 上的 Clash Verge，走同一选定节点。启动登录前，分别从两个隔离环境发起测试请求，在 Verge 的连接记录里核对最终节点。任一侧代理不可用就暂停登录，恢复后再将 CLI 发起的官方 HTTPS 授权链接交给专用 Firefox 打开。

先从日常终端运行 claude auth status。已登录就核对两个入口读到的是同一配置；需要登录就直接打开官方授权页。页面由我完成授权，随后从日常终端再次运行 claude auth status。交付快捷方式位置、两个入口实际共用的配置路径，以及验证到的登录状态。
```

## 注册账号

我在这一步停了很久，但主要是因为我之前乱尝试封了五个号，把我能用的邮箱都封光了。

最终我在tb购买了outlook邮箱并且包含接码服务，这个20左右就能搞定。可以在xhs看看各类邮箱的权重，基本越难注册的权重越高。如果有google老号是最好的，权重最高，但是无论什么邮箱，如果这个**账号封号过就永远不要再用了**，换新号。

tb买的号加上隔离环境，基本上就能安全创建账号了，接下来的这一周**轻量网页端对话**即可，中英文无所谓，先养号。

## 订阅pro

我走的是官方 iOS App 内购，用 Apple 礼品卡兑换的余额支付。走这个方法的话，需要外区账号，还有记得把自建节点也导入到手机中，并且关闭claude的后台权限，使用claude时全程开启节点。

升级时我遇到了 KYC。不要慌，A/的风控很严重，但是这一部的隐私他是没法获得的，这是交给第三方机构核查的，claude这是获得接口返回的通过/不通过，所以大胆用中国护照。country选择中国然后拍护照第一页。如果前面选错country，需要答错五次就可以退回选country阶段（答错可以在网上随便搜一下护照页照片，但尽量不要这样做，也会提高封号风险）。

不要一上来就定max，至少需要pro一个月以上比较安全。订阅成功，就开始愉快的使用吧！

![image-20261203234630417](images/claude/image-20261203234630417.png)

## 踩过的几个坑

| 当时看到什么                                                 | 后来怎么定位、怎么改                                         |
| ------------------------------------------------------------ | ------------------------------------------------------------ |
| 在 `isolated:/workspace$` 里敲 `.\Start.cmd`，报 command not found | 我已经在 Bash 里了。这里直接运行 `claude`；Windows 启动脚本只在外面用。 |
| 双击后图标消失，窗口过几秒才来                               | 启动器先同步代理、检查 HTTPS，再启动 WSLg 窗口。还有一次是 PowerShell 等待整个子进程树，把常驻桥接进程也等进去了。改为只等同步程序本身退出。 |
| 用了一阵窗口消失，再开只说「环境忙」                         | WSLg 重连后，Firefox 还占着 profile 锁，Windows 已找不到窗口。恢复逻辑先找窗口，只处理确认属于该浏览器的残留进程，其他 WSL 工作可以继续。 |
| 网页报 `PR_END_OF_FILE_ERROR`，或编码终端突然断连            | 先在出问题的那一侧测代理握手，再测 HTTPS。以前桥接进程断掉，旧端口还显示已连接。给桥接增加监督重启，之后在同一个 shell 中断开、恢复转发，再验证请求。 |
| OAuth 一直显示 “Too soon. Wait, then press again.”           | 在本地测试页手动点击也复现了负时间戳。我的 WSLg 1.0.65 用系统日期时间标记鼠标事件，Firefox 159 的 Wayland 路径按单调时钟解释。给隔离 Firefox 加 GTK 输入时间转换后，复测 **251 个事件、5 次测试点击，负时间戳为 0**。换机器先跑同一测试，再决定是否需要这个模块。 |

