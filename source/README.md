# 首页

<h1 class="home-intro">李黎明的官方网站，记录 AI 时代的软硬件实践：</h1>
<p class="home-focus">FPGA／IC 等硬件 · Web App 等软件 · AI Agent／AI 编程</p>

<section class="home-books" aria-label="原创教程">
  <article class="home-book-card">
    <a href="/books/linux/index.html" class="home-book-link" aria-label="打开 Linux 基础教程">
      <span class="home-book-cover">
        <img src="/static/cover/linux.jpg" alt="像素街机风格的 Linux 教程封面，包含 Tux 企鹅和终端元素" width="1280" height="720" />
      </span>
      <span class="home-book-title">Linux 教程</span>
      <span class="home-book-desc">面向 FPGA／IC 工作场景的零基础中文教程，从终端基础走进真实工程环境！</span>
    </a>
  </article>
</section>

<section class="home-latest" aria-labelledby="home-latest-title">
  <h2 id="home-latest-title">最新发表的博客文章：</h2>
  <div id="home-blog-list" class="home-blog-list" aria-live="polite"></div>
  <noscript><p><a href="/blogs/all/index.html">打开博客列表</a></p></noscript>
</section>

<script>
documentReady(async () => {
    const container = document.getElementById('home-blog-list');
    try {
        const resp = await fetch('/blogs/all/index.json');
        if (!resp.ok) {
            throw new Error(`Blog index returned ${resp.status}`);
        }
        const blogs = (await resp.json()).slice(0, 20);
        container.innerHTML = blogs.map(blog => {
            const date = new Date(blog.date).toLocaleDateString('en-US', {
                year: 'numeric', month: 'long', day: 'numeric'
            }).toUpperCase();
            return `<article class="home-blog-item">
    <time datetime="${blog.date}">${date}</time>
    <a href="${blog.uri}">${gitsite.encodeHtml(blog.title)}</a>
</article>`;
        }).join('');
    } catch (error) {
        console.error(error);
        container.innerHTML = '<p class="home-blog-error">博客列表暂时无法加载，请使用顶部“博客”入口。</p>';
    }
});
</script>
