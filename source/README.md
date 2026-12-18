# 首页

<h4>李黎明的官方网站为您提供 AI 时代的软硬件实践教程：</h4>

<div class="home-book-list">
    <div class="home-book-list-item">
        <a href="/books/fpga-design-basics/index.html" class="home-book-list-image" aria-label="打开 FPGA 基础教程">
            <div>
                <img src="/static/cover/fpga.jpg" alt="极简瑞士风格的 FPGA 基础教程封面，包含芯片与电路网格元素" width="1280" height="720" />
            </div>
            <div class="home-book-list-title">FPGA 基础教程</div>
            <div class="home-book-list-desc">从RTL编码到时序收敛的设计实践！</div>
        </a>
    </div>
    <div class="home-book-list-item">
        <a href="/books/linux/index.html" class="home-book-list-image" aria-label="打开 Linux 基础教程">
            <div>
                <img src="/static/cover/linux.jpg" alt="像素街机风格的 Linux 教程封面，包含 Tux 企鹅和终端元素" width="1280" height="720" />
            </div>
            <div class="home-book-list-title">Linux 教程</div>
            <div class="home-book-list-desc">面向FPGA／IC场景的零基础Linux教程！</div>
        </a>
    </div>
</div>

<h4>最新发表的博客文章：</h4>

<div id="home-blog-list" class="home-blog-list" aria-live="polite"></div>
<noscript><p><a href="/blogs/all/index.html">打开博客列表</a></p></noscript>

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
            return `<div class="home-blog-list-item">
    <div><time class="text-sm font-semibold uppercase" datetime="${blog.date}">${date}</time></div>
    <div><a href="${blog.uri}">${gitsite.encodeHtml(blog.title)}</a></div>
</div>`;
        }).join('');
    } catch (error) {
        console.error(error);
        container.innerHTML = '<p class="home-blog-error">博客列表暂时无法加载，请使用顶部“博客”入口。</p>';
    }
});
</script>
