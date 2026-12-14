/* Site-specific enhancements only: no analytics, comments or remote scripts. */

async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
    }

    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const copied = document.execCommand('copy');
    textarea.remove();
    if (!copied) {
        throw new Error('Copy command was not accepted');
    }
}

function initCopyCode() {
    document.querySelectorAll('pre.hljs').forEach((pre) => {
        if (pre.dataset.copyReady === 'true') {
            return;
        }
        pre.dataset.copyReady = 'true';

        const wrapper = document.createElement('div');
        wrapper.className = 'code-block-wrapper';
        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(pre);

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'code-copy-button';
        button.textContent = '复制';
        button.setAttribute('aria-label', '复制这段代码');

        const status = document.createElement('span');
        status.className = 'code-copy-status';
        status.setAttribute('aria-live', 'polite');

        button.addEventListener('click', async () => {
            const code = pre.querySelector('code');
            const text = code ? (code.innerText || code.textContent) : pre.innerText;
            button.disabled = true;
            try {
                await copyText(text || '');
                button.textContent = '已复制';
                status.textContent = '代码已复制到剪贴板';
            } catch (error) {
                button.textContent = '复制失败';
                status.textContent = '复制失败，请手动选择代码复制';
            } finally {
                window.setTimeout(() => {
                    button.textContent = '复制';
                    button.disabled = false;
                    status.textContent = '';
                }, 2000);
            }
        });

        wrapper.appendChild(button);
        wrapper.appendChild(status);
    });
}

if (!window.__pdf__) {
    documentReady(initCopyCode);
    gitsite.addContentChangedListener(initCopyCode);
}
