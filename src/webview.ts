import * as vscode from 'vscode';
import { ProblemData } from './extractor';

export function showProblemWebView(
    context: vscode.ExtensionContext,
    problem: ProblemData,
    problemCode: string
) {
    const panel = vscode.window.createWebviewPanel(
        'cfViewer',
        `CF: ${problemCode.toUpperCase()}`,
        vscode.ViewColumn.Beside,
        {
            enableScripts: true,
            localResourceRoots: []
        }
    );

    panel.webview.html = getWebViewContent(problem, problemCode);

    // Listen for messages from the WebView
    panel.webview.onDidReceiveMessage(async (message) => {
        if (message.command === 'createCpp') {
            await createCppFile(problemCode);
        }
        if (message.command === 'openInBrowser') {
            // Open the Codeforces problem URL in the default browser
            vscode.env.openExternal(vscode.Uri.parse(message.url));
        }
    }, undefined, context.subscriptions);
}

// Creates the .cpp file in the workspace
async function createCppFile(problemCode: string) {
    const code = problemCode.toUpperCase();
    const fileName = `${code}.cpp`;

    const workspaceFolders = vscode.workspace.workspaceFolders;
    if (!workspaceFolders || workspaceFolders.length === 0) {
        vscode.window.showErrorMessage('CF Viewer: Please open a folder in VS Code first.');
        return;
    }

    const folderUri = workspaceFolders[0].uri;
    const fileUri = vscode.Uri.joinPath(folderUri, fileName);

    try {
        await vscode.workspace.fs.stat(fileUri);
        const choice = await vscode.window.showWarningMessage(
            `${fileName} already exists. What do you want to do?`,
            'Open Existing',
            'Overwrite'
        );
        if (choice === 'Open Existing') {
            const doc = await vscode.workspace.openTextDocument(fileUri);
            await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);
            return;
        }
        if (choice !== 'Overwrite') {
            return;
        }
    } catch {
        // File does not exist, proceed to create
    }

    const cppTemplate = `//Author Swarnav Chatterjee
#include <bits/stdc++.h>
#include <iostream>
using namespace std;

#define int long long
#define pb push_back
#define all(x) (x).begin(), (x).end()


void solve() {
    
}

signed main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int t = 1;
    cin >> t;

    while(t--) {
        solve();
    }

    return 0;
}`;

    const encoder = new TextEncoder();
    await vscode.workspace.fs.writeFile(fileUri, encoder.encode(cppTemplate));

    const doc = await vscode.workspace.openTextDocument(fileUri);
    await vscode.window.showTextDocument(doc, vscode.ViewColumn.One);

    vscode.window.showInformationMessage(`✅ Created ${fileName} in your workspace!`);
}

function convertMath(html: string): string {
    html = html.replace(/\$\$\$(.+?)\$\$\$/gs, '\\($1\\)');
    html = html.replace(/\$\$(.+?)\$\$/gs, '\\[$1\\]');
    return html;
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function getWebViewContent(problem: ProblemData, problemCode: string): string {
    const statement = convertMath(problem.statement);
    const inputSpec = convertMath(problem.inputSpec);
    const outputSpec = convertMath(problem.outputSpec);
    const note = convertMath(problem.note);
    const code = problemCode.toUpperCase();

    // Build the Codeforces URL to pass to the browser button
    const contestId = code.match(/^(\d+)/)?.[1];
    const problemIndex = code.match(/([A-Z]\d*)$/)?.[1];
    const problemUrl = `https://codeforces.com/problemset/problem/${contestId}/${problemIndex}`;

    let samplesHtml = '';
    problem.samples.forEach((sample, index) => {
        const escapedInput = escapeHtml(sample.input);
        const escapedOutput = escapeHtml(sample.output);

        samplesHtml += `
        <div class="sample">
            <div class="sample-title">Example ${index + 1}</div>
            <div class="sample-grid">
                <div class="sample-block">
                    <div class="sample-label">
                        <span>Input</span>
                        <button class="copy-btn" onclick="copyText(this, \`${escapedInput}\`)">Copy</button>
                    </div>
                    <pre class="sample-pre">${escapedInput}</pre>
                </div>
                <div class="sample-block">
                    <div class="sample-label">
                        <span>Output</span>
                        <button class="copy-btn" onclick="copyText(this, \`${escapedOutput}\`)">Copy</button>
                    </div>
                    <pre class="sample-pre">${escapedOutput}</pre>
                </div>
            </div>
        </div>`;
    });

    const noteHtml = problem.note
        ? `<div class="section">
               <div class="section-title">Note</div>
               <div class="section-body">${note}</div>
           </div>`
        : '';

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">

    <meta http-equiv="Content-Security-Policy" content="
        default-src 'none';
        script-src 'unsafe-inline' https://cdn.jsdelivr.net;
        style-src 'unsafe-inline';
        img-src https://codeforces.com https://espresso.codeforces.com https://*.codeforces.com data:;
        font-src https://cdn.jsdelivr.net;
    ">

    <title>${problem.title}</title>

    <script>
        window.MathJax = {
            tex: {
                inlineMath: [['\\\\(', '\\\\)']],
                displayMath: [['\\\\[', '\\\\]']],
            },
            svg: { fontCache: 'global' }
        };
    </script>
    <script src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-svg.js"></script>

    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            font-size: 14px;
            line-height: 1.7;
            color: var(--vscode-editor-foreground);
            background-color: var(--vscode-editor-background);
            padding: 24px 32px;
            max-width: 860px;
            margin: 0 auto;
        }

        h1 {
            font-size: 22px;
            font-weight: 700;
            margin-bottom: 6px;
        }

        .meta {
            display: flex;
            gap: 24px;
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            margin-bottom: 16px;
            padding-bottom: 12px;
            border-bottom: 1px solid var(--vscode-panel-border);
            align-items: center;
            flex-wrap: wrap;
        }

        .meta-left {
            display: flex;
            gap: 24px;
            flex: 1;
            align-items: center;
        }

        .meta-buttons {
            display: flex;
            gap: 8px;
            align-items: center;
        }

        .create-cpp-btn {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            border-radius: 5px;
            padding: 5px 14px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .create-cpp-btn:hover {
            background: var(--vscode-button-hoverBackground);
        }

        .create-cpp-btn.created {
            background: var(--vscode-testing-iconPassed);
        }

        /* Browser button — secondary style */
        .browser-btn {
            background: transparent;
            color: var(--vscode-button-background);
            border: 1px solid var(--vscode-button-background);
            border-radius: 5px;
            padding: 5px 14px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .browser-btn:hover {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
        }

        .section {
            margin-bottom: 24px;
        }

        .section-title {
            font-size: 15px;
            font-weight: 600;
            margin-bottom: 8px;
            border-left: 3px solid var(--vscode-focusBorder);
            padding-left: 8px;
        }

        .section-body {
            padding-left: 4px;
        }

        img {
            max-width: 100%;
            height: auto;
            display: block;
            margin: 12px 0;
        }

        .sample {
            margin-bottom: 20px;
        }

        .sample-title {
            font-weight: 600;
            margin-bottom: 8px;
            font-size: 13px;
            color: var(--vscode-descriptionForeground);
        }

        .sample-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
        }

        .sample-block {
            background: var(--vscode-textBlockQuote-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            overflow: hidden;
        }

        .sample-label {
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            padding: 6px 12px;
            background: var(--vscode-panel-border);
            color: var(--vscode-descriptionForeground);
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .sample-pre {
            margin: 0;
            padding: 12px;
            font-family: 'Courier New', Courier, monospace;
            font-size: 13px;
            white-space: pre;
            overflow-x: auto;
            color: var(--vscode-editor-foreground);
            background: transparent;
            line-height: 1.5;
        }

        .copy-btn {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            border-radius: 4px;
            padding: 2px 8px;
            font-size: 10px;
            cursor: pointer;
            font-weight: 500;
        }

        .copy-btn:hover {
            background: var(--vscode-button-hoverBackground);
        }

        .copy-btn.copied {
            background: var(--vscode-testing-iconPassed);
        }

        p {
            margin: 0 0 10px 0;
        }
    </style>
</head>
<body>

    <h1>${problem.title}</h1>

    <div class="meta">
        <div class="meta-left">
            <span>⏱ Time limit: ${problem.timeLimit}</span>
            <span>💾 Memory limit: ${problem.memoryLimit}</span>
        </div>
        <div class="meta-buttons">
            <button class="browser-btn" onclick="openInBrowser()">
                🌐 Open in Browser
            </button>
            <button class="create-cpp-btn" onclick="createCpp(this)">
                ＋ Create ${code}.cpp
            </button>
        </div>
    </div>

    <div class="section">
        <div class="section-body">${statement}</div>
    </div>

    <div class="section">
        <div class="section-title">Input</div>
        <div class="section-body">${inputSpec}</div>
    </div>

    <div class="section">
        <div class="section-title">Output</div>
        <div class="section-body">${outputSpec}</div>
    </div>

    <div class="section">
        <div class="section-title">Examples</div>
        ${samplesHtml}
    </div>

    ${noteHtml}

    <script>
        const vscode = acquireVsCodeApi();

        function openInBrowser() {
            vscode.postMessage({
                command: 'openInBrowser',
                url: '${problemUrl}'
            });
        }

        function createCpp(btn) {
            btn.textContent = 'Creating...';
            btn.disabled = true;
            vscode.postMessage({ command: 'createCpp' });

            setTimeout(() => {
                btn.textContent = '✅ ${code}.cpp Created!';
                btn.classList.add('created');
            }, 1000);
        }

        function copyText(btn, text) {
            const textarea = document.createElement('textarea');
            textarea.innerHTML = text;
            const decoded = textarea.value;

            navigator.clipboard.writeText(decoded).then(() => {
                btn.textContent = 'Copied!';
                btn.classList.add('copied');
                setTimeout(() => {
                    btn.textContent = 'Copy';
                    btn.classList.remove('copied');
                }, 2000);
            });
        }
    </script>

</body>
</html>`;
}