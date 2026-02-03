// Markdown Parser
const MarkdownParser = {
    parse(text) {
        if (!text) return '';
        
        let html = text
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/^###### (.*$)/gim, '<h6>$1</h6>')
            .replace(/^##### (.*$)/gim, '<h5>$1</h5>')
            .replace(/^#### (.*$)/gim, '<h4>$1</h4>')
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            .replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/___(.*?)___/g, '<strong><em>$1</em></strong>')
            .replace(/__(.*?)__/g, '<strong>$1</strong>')
            .replace(/_(.*?)_/g, '<em>$1</em>')
            .replace(/~~(.*?)~~/g, '<del>$1</del>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/```(\w+)?\n([\s\S]*?)```/g, (match, lang, code) => `<pre><code>${code.trim()}</code></pre>`)
            .replace(/^> (.*$)/gim, '<blockquote>$1</blockquote>')
            .replace(/^-{3,}$|^\*{3,}$|^_{3,}$/gim, '<hr>')
            .replace(/!\[(.*?)\]\((.*?)\)/g, '<img alt="$1" src="$2">')
            .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank">$1</a>');
        
        // Lists
        const lines = html.split('\n');
        let result = [];
        let inUl = false;
        let inOl = false;
        
        for (let line of lines) {
            const ulMatch = line.match(/^\s*[-*+] (.*)$/);
            const olMatch = line.match(/^\s*(\d+)\. (.*)$/);
            
            if (ulMatch) {
                if (!inUl) { result.push('<ul>'); inUl = true; }
                if (inOl) { result.push('</ol>'); inOl = false; }
                result.push(`<li>${ulMatch[1]}</li>`);
            } else if (olMatch) {
                if (!inOl) { result.push('<ol>'); inOl = true; }
                if (inUl) { result.push('</ul>'); inUl = false; }
                result.push(`<li>${olMatch[2]}</li>`);
            } else {
                if (inUl) { result.push('</ul>'); inUl = false; }
                if (inOl) { result.push('</ol>'); inOl = false; }
                result.push(line);
            }
        }
        if (inUl) result.push('</ul>');
        if (inOl) result.push('</ol>');
        html = result.join('\n');
        
        // Tables
        const tableRegex = /(\|[^\n]+\|\n?)(\|[-:\|\s]+\|\n?)?((?:\|[^\n]+\|\n?)*)/g;
        html = html.replace(tableRegex, (match, header, separator, rows) => {
            if (!header || !rows) return match;
            const headers = header.trim().split('|').filter(c => c).map(c => `<th>${c.trim()}</th>`).join('');
            const bodyRows = rows.trim().split('\n').map(row => {
                const cells = row.split('|').filter(c => c).map(c => `<td>${c.trim()}</td>`).join('');
                return `<tr>${cells}</tr>`;
            }).join('');
            return `<table><thead><tr>${headers}</tr></thead><tbody>${bodyRows}</tbody></table>`;
        });
        
        html = html.replace(/\n/g, '<br>');
        html = html.replace(/<br><br>/g, '</p><p>');
        
        return html;
    }
};

// Example Data
const markdownExamples = [
    {
        title: 'Headers',
        description: 'Use # symbols to create headers',
        code: `# Heading 1
## Heading 2
### Heading 3
#### Heading 4`
    },
    {
        title: 'Emphasis',
        description: 'Bold, italic, and strikethrough text',
        code: `**Bold text**
*Italic text*
***Bold and italic***
~~Strikethrough~~`
    },
    {
        title: 'Lists',
        description: 'Ordered and unordered lists',
        code: `- Item 1
- Item 2
  - Nested item
- Item 3

1. First item
2. Second item
3. Third item`
    },
    {
        title: 'Links',
        description: 'Create clickable links',
        code: `[OpenAI](https://openai.com)
[GitHub](https://github.com)`
    },
    {
        title: 'Images',
        description: 'Embed images with alt text',
        code: `![Alt text](https://via.placeholder.com/150)`
    },
    {
        title: 'Blockquotes',
        description: 'Quote text with > symbol',
        code: `> This is a blockquote.
> It can span multiple lines.`
    },
    {
        title: 'Code',
        description: 'Inline and block code',
        code: `Inline \`code\` example

\`\`\`javascript
function hello() {
    console.log("Hello!");
}
\`\`\``
    },
    {
        title: 'Tables',
        description: 'Create tables with pipes',
        code: `| Header 1 | Header 2 |
|----------|----------|
| Cell 1   | Cell 2   |
| Cell 3   | Cell 4   |`
    },
    {
        title: 'Horizontal Rule',
        description: 'Create a dividing line',
        code: `Some text above

---

Some text below`
    }
];

// DOM Elements
const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
const themeToggle = document.getElementById('theme-toggle');
const clearBtn = document.getElementById('clear-btn');
const examplesGrid = document.getElementById('examples-grid');
const toast = document.getElementById('toast');

const defaultContent = `# Welcome to Markdown Cheat Sheet!

This is a **live preview** editor. Type markdown on the left and see the result on the right.

## Features
- Live preview as you type
- Clean, modern UI
- Dark/Light mode toggle
- Copy examples with one click

Try it out!`;

function initTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);
}

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
    themeToggle.innerHTML = theme === 'dark' ? '☀️' : '🌙';
}

function updatePreview() {
    preview.innerHTML = MarkdownParser.parse(editor.value);
}

function clearEditor() {
    editor.value = '';
    updatePreview();
}

async function copyToClipboard(text, button) {
    try {
        await navigator.clipboard.writeText(text);
        showToast('Copied to clipboard!');
        button.textContent = '✓ Copied';
        button.classList.add('copied');
        setTimeout(() => {
            button.textContent = '📋 Copy';
            button.classList.remove('copied');
        }, 2000);
    } catch (err) {
        const textArea = document.createElement('textarea');
        textArea.value = text;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showToast('Copied to clipboard!');
    }
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2000);
}

function renderExamples() {
    examplesGrid.innerHTML = markdownExamples.map(example => `
        <div class="example-card">
            <div class="example-header">
                <span>${example.title}</span>
            </div>
            <div class="example-content">
                <div class="example-description">${example.description}</div>
                <div class="code-block">
                    <button class="copy-btn" data-code="${encodeURIComponent(example.code)}">📋 Copy</button>
                    <pre>${example.code.replace(/</