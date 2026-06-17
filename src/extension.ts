import * as vscode from 'vscode';
import { parseProblemCode } from './parser';
import { fetchProblemPage } from './fetcher';
import { extractProblem } from './extractor';
import { showProblemWebView } from './webview';

export function activate(context: vscode.ExtensionContext) {
    console.log('CF Viewer is now active!');

    // Register main command
    const openProblem = vscode.commands.registerCommand('cf-view.openProblem', async () => {
        await handleOpenProblem(context);
    });

    // Register history command
    const showHistory = vscode.commands.registerCommand('cf-view.showHistory', async () => {
        await handleShowHistory(context);
    });

    context.subscriptions.push(openProblem, showHistory);
}

async function handleOpenProblem(context: vscode.ExtensionContext, prefill?: string) {
    const problemCode = await vscode.window.showInputBox({
        prompt: 'Enter a Codeforces problem code',
        placeHolder: 'e.g. 71A, 1899C, 236A',
        value: prefill || '',
        validateInput: (value) => {
            const valid = /^\d+[A-Za-z]\d*$/.test(value.trim());
            if (!valid) {
                return 'Invalid format. Use format like 71A or 1899C';
            }
            return null;
        }
    });

    if (!problemCode) {
        return;
    }

    const parsed = parseProblemCode(problemCode);
    if (!parsed) {
        vscode.window.showErrorMessage('Could not parse problem code.');
        return;
    }

    vscode.window.withProgress(
        {
            location: vscode.ProgressLocation.Notification,
            title: `CF Viewer: Fetching problem ${problemCode.toUpperCase()}...`,
            cancellable: false
        },
        async () => {
            try {
                const html = await fetchProblemPage(parsed.primaryUrl, parsed.fallbackUrl);
                const problem = extractProblem(html);

                if (!problem) {
                    vscode.window.showErrorMessage('Could not extract problem. Page structure may have changed.');
                    return;
                }

                // Save to history
                saveToHistory(context, problemCode.toUpperCase(), problem.title);

                // Open the webview
                showProblemWebView(context, problem, problemCode);

            } catch (err: any) {
                vscode.window.showErrorMessage(`CF Viewer Error: ${err.message}`);
            }
        }
    );
}

async function handleShowHistory(context: vscode.ExtensionContext) {
    // Get history from storage
    const history: { code: string; title: string; time: string }[] =
        context.globalState.get('cf-view.history', []);

    if (history.length === 0) {
        vscode.window.showInformationMessage('CF Viewer: No problem history yet. Open a problem first!');
        return;
    }

    // Show history as a quick pick list
    const items = history.map(entry => ({
        label: `$(history) ${entry.code}`,
        description: entry.title,
        detail: `Viewed on ${entry.time}`,
        code: entry.code
    }));

    // Add a clear history option at the bottom
    items.push({
        label: '$(trash) Clear History',
        description: '',
        detail: 'Remove all history entries',
        code: '__clear__'
    });

    const selected = await vscode.window.showQuickPick(items, {
        placeHolder: 'Select a problem to reopen or clear history',
        matchOnDescription: true,
    });

    if (!selected) {
        return;
    }

    if (selected.code === '__clear__') {
        await context.globalState.update('cf-view.history', []);
        vscode.window.showInformationMessage('CF Viewer: History cleared.');
        return;
    }

    // Reopen the selected problem
    await handleOpenProblem(context, selected.code);
}

function saveToHistory(
    context: vscode.ExtensionContext,
    code: string,
    title: string
) {
    const history: { code: string; title: string; time: string }[] =
        context.globalState.get('cf-view.history', []);

    // Remove duplicate if already exists
    const filtered = history.filter(h => h.code !== code);

    // Add to top of history
    filtered.unshift({
        code,
        title,
        time: new Date().toLocaleString()
    });

    // Keep only last 20 problems
    const trimmed = filtered.slice(0, 20);

    context.globalState.update('cf-view.history', trimmed);
}

export function deactivate() {}