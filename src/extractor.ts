import * as cheerio from 'cheerio';

export interface ProblemData {
    title: string;
    timeLimit: string;
    memoryLimit: string;
    statement: string;
    inputSpec: string;
    outputSpec: string;
    samples: { input: string; output: string }[];
    note: string;
}

export function extractProblem(html: string): ProblemData | null {
    const $ = cheerio.load(html);

    if (!$('.problem-statement').length) {
        return null;
    }

    const title = $('.problem-statement .title').first().text().trim();
    const timeLimit = $('.problem-statement .time-limit').first().text().replace('time limit per test', '').trim();
    const memoryLimit = $('.problem-statement .memory-limit').first().text().replace('memory limit per test', '').trim();

    let statement = '';
    $('.problem-statement > div').each((i, el) => {
        const className = $(el).attr('class') || '';
        if (
            !className.includes('title') &&
            !className.includes('header') &&
            !className.includes('input-specification') &&
            !className.includes('output-specification') &&
            !className.includes('sample-tests') &&
            !className.includes('note')
        ) {
            statement += $.html(el);
        }
    });

    const inputSpec = $('.input-specification').html() || '';
    const outputSpec = $('.output-specification').html() || '';

    // Fixed sample extraction — handles both old and new Codeforces HTML structures
    const samples: { input: string; output: string }[] = [];

    $('.sample-tests').each((_, sampleTests) => {
        const inputs: string[] = [];
        const outputs: string[] = [];

        // Collect all input blocks
        $(sampleTests).find('.input').each((_, inputEl) => {
            const pre = $(inputEl).find('pre');
            // Handle case where pre contains multiple divs (newer CF format)
            if (pre.find('div').length > 0) {
                const lines: string[] = [];
                pre.find('div').each((_, div) => {
                    lines.push($(div).text());
                });
                inputs.push(lines.join('\n'));
            } else {
                inputs.push(pre.text().trim());
            }
        });

        // Collect all output blocks
        $(sampleTests).find('.output').each((_, outputEl) => {
            const pre = $(outputEl).find('pre');
            if (pre.find('div').length > 0) {
                const lines: string[] = [];
                pre.find('div').each((_, div) => {
                    lines.push($(div).text());
                });
                outputs.push(lines.join('\n'));
            } else {
                outputs.push(pre.text().trim());
            }
        });

        // Pair inputs with outputs
        for (let i = 0; i < inputs.length; i++) {
            samples.push({
                input: inputs[i],
                output: outputs[i] || ''
            });
        }
    });

    const note = $('.note').html() || '';

    return {
        title,
        timeLimit,
        memoryLimit,
        statement,
        inputSpec,
        outputSpec,
        samples,
        note
    };
}