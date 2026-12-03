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

  // 新歌放入 assets/music/，按播放顺序添加到这里。cover（封面）可省略。
  playlist: [
    {
      title: "Me",
      artist: "ELECTROCUTICA",
      src: "assets/music/electrocutica-me.mp3",
      cover: "assets/music/electrocutica-me.png",
    },
    {
      title: "Calling (feat. marok)",
      artist: "mamomo / MAROK",
      src: "assets/music/mamomo-marok-calling.mp3",
      cover: "assets/music/mamomo-marok-calling.jpg",
    },
    {
      title: "Mirage of Mind",
      artist: "ハム / F9",
      src: "assets/music/hamu-f9-mirage-of-mind.mp3",
      cover: "assets/music/hamu-f9-mirage-of-mind.jpg",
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
      title: "晴雨表",
      year: "2026",
      description: "一个命令行天气工具，只回答一个问题：出门要不要带伞。",
      tags: ["Rust", "CLI"],
      url: "https://github.com/your-github-id/qingyubiao",
    },
    {
      title: "旧信箱",
      year: "2026",
      description: "写一封信给一年后的自己，到日子才会寄到你的邮箱。",
      tags: ["Go", "PostgreSQL", "定时任务"],
      url: "https://github.com/your-github-id/old-mailbox",
    },
    {
      title: "雾窗",
      year: "2025",
      description: "这个网站首页的那扇窗：Canvas 做的雾气、水珠和太阳雨，单独整理成了一个小库。",
      tags: ["TypeScript", "Canvas"],
      url: "https://github.com/your-github-id/fog-window",
    },
    {
      title: "小本子",
      year: "2024",
      description: "只给自己用的 Markdown 笔记应用，离线优先，打开不到一秒。",
      tags: ["Tauri", "SQLite"],
      url: "https://github.com/your-github-id/notebook",
    },
  ],

  // —— 博客 ——
  // date：YYYY-MM-DD
  posts: [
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
