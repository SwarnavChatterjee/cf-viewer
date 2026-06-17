import axios from 'axios';

const HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/114.0 Safari/537.36',
    'Accept-Language': 'en-US,en;q=0.9',
};

export async function fetchProblemPage(primaryUrl: string, fallbackUrl: string): Promise<string> {
    // Try primary URL first
    try {
        const response = await axios.get(primaryUrl, {
            headers: HEADERS,
            timeout: 10000
        });

        // Codeforces sometimes returns 200 even for missing problems
        // so we check if the problem statement actually exists in the HTML
        if (response.status === 200 && response.data.includes('problem-statement')) {
            return response.data;
        }
    } catch (err) {
        // Primary URL failed, will try fallback
        console.log('Primary URL failed, trying fallback...');
    }

    // Try fallback URL
    try {
        const response = await axios.get(fallbackUrl, {
            headers: HEADERS,
            timeout: 10000
        });

        if (response.status === 200 && response.data.includes('problem-statement')) {
            return response.data;
        }
    } catch (err) {
        console.log('Fallback URL also failed');
    }

    throw new Error('Problem not found on Codeforces. Please check the problem code and try again.');
}