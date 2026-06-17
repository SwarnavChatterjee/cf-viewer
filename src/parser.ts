export interface ParsedProblem {
    contestId: string;
    problemIndex: string;
    primaryUrl: string;
    fallbackUrl: string;
}

export function parseProblemCode(code: string): ParsedProblem | null {
    const match = code.trim().toUpperCase().match(/^(\d+)([A-Z]\d*)$/);

    if (!match) {
        return null;
    }

    const contestId = match[1];
    const problemIndex = match[2];

    // Some problems (especially older ones) only exist on one of these URLs
    // We try the contest URL first, then fall back to problemset URL
    const primaryUrl = `https://codeforces.com/contest/${contestId}/problem/${problemIndex}`;
    const fallbackUrl = `https://codeforces.com/problemset/problem/${contestId}/${problemIndex}`;

    return { contestId, problemIndex, primaryUrl, fallbackUrl };
}