/*
 * 小晴天 · 站点内容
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
  name: "你的名字",
  greeting: "你好，我是",
  tagline: "写代码，也写一点关于天气的心事。",
  description: "一个写代码的人。这里放着我做过的东西，和一些写给晴天的日记。",

  about: {
    lead: "我喜欢雨刚停的时候：天还没完全亮起来，可光已经先落下来了。",
    paragraphs: [
      "白天写代码，大多是后端和一点点前端，偶尔也会为一个没人注意到的动画调一整个晚上。",
      "我相信好的工具应该像晴天一样：不打扰人，但在场。这个网站记录我做过的东西，也记录一些写代码之外的小情绪。",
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
    { label: "GitHub", url: "https://github.com/your-github-id" },
    { label: "邮箱", url: "mailto:you@example.com" },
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

  footer: "愿你也有一个小晴天。",
};
