/*
 * Chenshengm · 站点内容
 * ------------------------------------------------------------
 * 这是整个网站唯一需要经常改的文件。
 * 改完保存、推送到 GitHub，几十秒后网站就会更新。
 *
 * 新增一篇文章：
 *   1. 在 posts/ 目录里新建一个 .md 文件，比如 posts/my-first-post.md
 *   2. 在下面 posts 列表最前面加一条，slug 写文件名（不带 .md）
 */

window.SITE = {
  // —— 你是谁 ——
  name: "Chenshengm",
  greeting: "你好，我是",
  tagline: "",
  description: "",

  about: {
    lead: "无论今后发生什么，请不要后悔与我相遇。",
    paragraphs: [
      "AI专业博士生，研究AI4S。喜欢唱歌，打音游，游戏制作，羽毛球，乒乓球~",
      "和我组一辈子乐队吧！",
    ],
  },

  // 新歌放入 assets/music/，按播放顺序添加。cover 和 mobileSrc（轻量 AAC 版本）可省略。
  playlist: [
    {
      title: "Me",
      artist: "ELECTROCUTICA",
      src: "assets/music/electrocutica-me.mp3",
      mobileSrc: "assets/music/mobile/electrocutica-me.m4a",
      cover: "assets/music/electrocutica-me.png",
    },
    {
      title: "Calling (feat. marok)",
      artist: "mamomo / MAROK",
      src: "assets/music/mamomo-marok-calling.mp3",
      mobileSrc: "assets/music/mobile/mamomo-marok-calling.m4a",
      cover: "assets/music/mamomo-marok-calling.jpg",
    },
    {
      title: "Mirage of Mind",
      artist: "ハム / F9",
      src: "assets/music/hamu-f9-mirage-of-mind.mp3",
      mobileSrc: "assets/music/mobile/hamu-f9-mirage-of-mind.m4a",
      cover: "assets/music/hamu-f9-mirage-of-mind.jpg",
    },
    {
      title: "A tribute to G.W.",
      artist: "大嶋啓之",
      src: "assets/music/oshima-a-tribute-to-gw.mp3",
      mobileSrc: "assets/music/mobile/oshima-a-tribute-to-gw.m4a",
      cover: "assets/music/oshima-a-tribute-to-gw.jpg",
    },
    {
      title: "水蓮",
      artist: "削除",
      src: "assets/music/sakuzyo-suiren.mp3",
      mobileSrc: "assets/music/mobile/sakuzyo-suiren.m4a",
      cover: "assets/music/sakuzyo-suiren.jpg",
    },
    {
      title: "雨に祈りを (feat. 木下珠子)",
      artist: "onoken / 木下珠子",
      src: "assets/music/onoken-ame-ni-inori-wo.mp3",
      mobileSrc: "assets/music/mobile/onoken-ame-ni-inori-wo.m4a",
      cover: "assets/music/onoken-ame-ni-inori-wo.jpg",
    },
    {
      title: "Monochrome Re.Surgence",
      artist: "Feryquitous / F9",
      src: "assets/music/feryquitous-f9-monochrome-resurgence.mp3",
      mobileSrc: "assets/music/mobile/feryquitous-f9-monochrome-resurgence.m4a",
      cover: "assets/music/feryquitous-f9-monochrome-resurgence.jpg",
    },
  ],

  // —— 联系方式（不需要的删掉即可）——
  links: [
    { label: "GitHub", url: "https://github.com/Chenshengm" },
    { label: "Mail", url: "mailto:wsfkmlalala@qq.com" },
  ],

  // —— 项目 ——
  // year：年份；tags：技术栈；url：项目主页或仓库
  projects: [
    {
      title: "SteamPY Price Detector",
      year: "2026",
      description: "帮我盯着 SteamPY 上国区游戏激活码的最低价，降到目标价就发邮件提醒。",
      tags: ["Python", "价格监测"],
      url: "https://github.com/Chenshengm/steampy-price-detector",
    },
    {
      title: "Research Workflow",
      year: "2026",
      description: "我画论文插图用的「橘子海」配色，附离线取色器和绘图示例。",
      tags: ["Python", "科研绘图"],
      url: "https://github.com/Chenshengm/Research-Workflow",
    },
  ],

  // —— 博客 ——
  // date：YYYY-MM-DD
  posts: [
    {
      slug: "four-years-with-ai",
      viewCountKey: "ai_use",
      title: "勇闯无人区的四年后，这里已经没有位置了",
      date: "2026-12-05",
      summary: "从数据结构课上反复敲「继续」，到让 AI 自己检查代码，回头看看我从搬运工变成许愿者的四年。",
      tags: ["AI", "使用心得"],
    },
    {
      slug: "claude-setup-notes",
      viewCountKey: "claude-use",
      title: "Claude 从注册到使用纯干货心得",
      date: "2026-12-05",
      summary: "用上 Claude 的第一个月，我把固定节点、隔离浏览器、Claude Code 终端和订阅时踩过的坑记了下来。",
      tags: ["Claude", "使用心得"],
    },
    {
      slug: "alternate-reality-games",
      title: "你的下一款游戏，又何必是游戏？——ARG",
      date: "2023-03-24",
      summary: "从《孔明の罠》里一闪而过的线索，到我在 Phigros 娱乐赛里解过的三道谜题。",
      tags: ["游戏", "ARG", "Phigros"],
    },
    {
      slug: "who-plays-arcade-games",
      title: "这年头，到底是谁在玩街机啊？",
      date: "2023-12-02",
      summary: "连续三个周四，我在西单一家电玩城看到同一台街机前总有人排队。直到自己戴上手套，我才明白舞萌玩家为什么爱「出勤」。",
      tags: ["街机", "舞萌 DX", "音游"],
    },
    {
      slug: "speaking",
      title: "说话",
      date: "2022-05-31",
      summary: "抽奖得来的一颗种子，据说能长成会说话的植物。我把它种在宿舍楼前，每天早上教它说「你好」。",
      tags: ["短篇小说"],
    },
  ],

  footer: "愿你也有一个晴天。",
};
