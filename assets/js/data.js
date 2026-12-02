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
    lead: "我喜欢雨刚停的时候：天还没完全亮起来，可光已经先落下来了。",
    paragraphs: [
      "AI专业博士生，研究AI4S。喜欢唱歌，打音游，游戏制作，羽毛球，乒乓球，二次元~",
      "和我组一辈子乐队吧！",
    ],
    // “此刻”栏，随时更新
    now: [
      { label: "在做", value: "这个网站，以及一个还没想好名字的小工具" },
      { label: "在读", value: "《设计数据密集型应用》" },
      { label: "在听", value: "下雨天的白噪音" },
      { label: "常用", value: "TypeScript、Python、Go、Rust、PostgreSQL" },
    ],
  },

  // —— 联系方式（不需要的删掉即可）——
  links: [
    { label: "GitHub", url: "https://github.com/Chenshengm" },
    { label: "Mail", url: "mailto:wsfkmlalala@eqq.com" },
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

  // —— 日记 / 博客 ——
  // date：YYYY-MM-DD
  // weather：晴 / 多云 / 阴 / 小雨 / 太阳雨 / 雪（会显示成日记里的天气）
  posts: [
    {
      slug: "a-window-for-this-site",
      title: "给这个网站开一扇窗",
      date: "2026-12-02",
      weather: "太阳雨",
      summary: "首页那层能被擦掉的雾，是怎么用两张 Canvas 和一个 destination-out 做出来的。",
      tags: ["前端", "Canvas"],
    },
    {
      slug: "ten-minutes-before-the-rain-stops",
      title: "雨停之前的十分钟",
      date: "2026-11-16",
      weather: "小雨",
      summary: "等 CI 跑完的那十分钟里，我在想一些和代码无关的事。",
      tags: ["随笔"],
    },
    {
      slug: "a-small-obsession-with-readme",
      title: "关于 README 的一点偏执",
      date: "2026-10-03",
      weather: "晴",
      summary: "一个项目的第一印象，往往在 README 的前五行就决定了。",
      tags: ["工程", "写作"],
    },
  ],

  footer: "愿你也有一个晴天。",
};
