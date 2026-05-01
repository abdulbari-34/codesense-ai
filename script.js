let history = JSON.parse(localStorage.getItem('cs_history')) || [];

async function processAI(type) {
    const code = document.getElementById('codeInput').value.trim();
    const mode = document.getElementById('modeSelect').value;
    
    if (!code) return alert("Please enter some code.");

    toggleLoading(true);

    const prompt = `Analyze this code: ${code}. Mode: ${mode}. Return ONLY JSON with: {"explanation": "...", "fixed_code": "...", "tip": "...", "error_type": "...", "difficulty": "...", "concept": "..."}`;

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        const result = await response.json();
        const data = JSON.parse(result.choices[0].message.content);
        
        displayResult(data);
        saveHistory(code, data, mode);
    } catch (e) {
        alert("Make sure GROQ_API_KEY is added to Vercel.");
    } finally {
        toggleLoading(false);
    }
}

function displayResult(data) {
    document.getElementById('resultArea').classList.remove('d-none');
    document.getElementById('explanationText').innerText = data.explanation;
    document.getElementById('fixedCodeBlock').innerText = data.fixed_code;
    document.getElementById('tipText').innerText = data.tip;

    const bc = document.getElementById('badgeContainer');
    bc.innerHTML = data.error_type ? `
        <span class="badge bg-danger-subtle text-danger border border-danger-subtle">${data.error_type}</span>
        <span class="badge bg-primary-subtle text-primary border border-primary-subtle">${data.concept}</span>
    ` : '';
}

function toggleLoading(show) {
    document.getElementById('loading').classList.toggle('d-none', !show);
    document.getElementById('resultArea').classList.add('d-none');
}

function showTab(tab) {
    document.getElementById('analyze-tab').classList.toggle('d-none', tab !== 'analyze');
    document.getElementById('history-tab').classList.toggle('d-none', tab !== 'history');
    
    document.getElementById('nav-analyze').classList.toggle('active', tab === 'analyze');
    document.getElementById('nav-history').classList.toggle('active', tab === 'history');
    
    if(tab === 'history') renderHistory();
}

function saveHistory(code, data, mode) {
    history.unshift({ ...data, code, mode, time: new Date().toLocaleTimeString() });
    if(history.length > 10) history.pop();
    localStorage.setItem('cs_history', JSON.stringify(history));
}

function renderHistory() {
    const list = document.getElementById('historyList');
    if(history.length === 0) {
        list.innerHTML = '<p class="text-center mt-5 text-muted">No history found.</p>';
        return;
    }
    list.innerHTML = history.map((h, i) => `
        <div class="col-md-6">
            <div class="bg-white border p-3 rounded-3" onclick="loadHistoryItem(${i})" style="cursor:pointer">
                <div class="d-flex justify-content-between x-small text-muted mb-2">
                    <span>${h.mode}</span>
                    <span>${h.time}</span>
                </div>
                <code class="text-primary text-truncate d-block">${h.code.substring(0, 50)}...</code>
            </div>
        </div>
    `).join('');
}

function loadHistoryItem(i) {
    const item = history[i];
    document.getElementById('codeInput').value = item.code;
    displayResult(item);
    showTab('analyze');
}

function copyCode() {
    const text = document.getElementById('fixedCodeBlock').innerText;
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
}

function clearHistory() {
    history = [];
    localStorage.removeItem('cs_history');
    renderHistory();
}