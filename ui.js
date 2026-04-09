// ui.js

function initUI(sim, agent) {
    // Mode Buttons
    const btnSingle = document.getElementById('btn-mode-single');
    const btnNetwork = document.getElementById('btn-mode-network');
    
    btnSingle.addEventListener('click', () => {
        btnSingle.classList.add('active');
        btnNetwork.classList.remove('active');
        sim.setNetworkMode(false);
        sim.spawnRate = document.getElementById('traffic-density').value / 1000;
        updateInsight("Operating in Single Junction mode.");
    });
    
    btnNetwork.addEventListener('click', () => {
        btnNetwork.classList.add('active');
        btnSingle.classList.remove('active');
        sim.setNetworkMode(true);
        sim.spawnRate = (document.getElementById('traffic-density').value / 1000) * 1.5; // Simulate network density
        updateInsight("City Network simulation active. Adapting signals network-wide.");
    });

    // Sliders
    const densitySlider = document.getElementById('traffic-density');
    const valDensity = document.getElementById('val-density');
    densitySlider.addEventListener('input', (e) => {
        const val = e.target.value;
        valDensity.innerText = val + '%';
        sim.spawnRate = (val / 1000) * (sim.isNetworkMode ? 1.5 : 1);
    });

    const speedSlider = document.getElementById('sim-speed');
    const valSpeed = document.getElementById('val-speed');
    speedSlider.addEventListener('input', (e) => {
        const val = parseInt(e.target.value);
        valSpeed.innerText = val + 'x';
        sim.simSpeed = val;
    });

    // Toggles
    const aiToggle = document.getElementById('ai-toggle');
    aiToggle.addEventListener('change', (e) => {
        agent.enabled = e.target.checked;
        document.getElementById('stat-ai').innerText = agent.enabled ? 'Active (Q-Learning)' : 'Disabled (Fixed)';
        updateInsight(agent.enabled ? "AI Optimization Enabled: Monitoring queues..." : "Fixed-Time control activated.");
    });

    const busToggle = document.getElementById('bus-toggle');
    busToggle.addEventListener('change', (e) => {
        sim.busesEnabled = e.target.checked;
    });
}

function updateStatsUI(sim) {
    document.getElementById('stat-vehicles').innerText = sim.vehicles.length;
    
    // Convert wait time (ticks) to roughly seconds
    let waitStr = (sim.avgWaitTime / 60).toFixed(1) + 's';
    document.getElementById('stat-wait').innerText = waitStr;

    // Congestion logic based on queue lengths
    let totalQ = sim.stats.queues.NS + sim.stats.queues.EW;
    let congestionLvl = "Low";
    let congestionColor = "#4ade80"; // green
    let barWidth = 20;

    if (totalQ > 5) {
        congestionLvl = "Moderate";
        congestionColor = "#eab308"; // yellow
        barWidth = 50;
    }
    if (totalQ > 15) {
        congestionLvl = "High";
        congestionColor = "#f97316"; // orange
        barWidth = 80;
    }
    if (totalQ > 25) {
        congestionLvl = "Severe";
        congestionColor = "#ef4444"; // red
        barWidth = 100;
    }

    document.getElementById('stat-congestion').innerText = congestionLvl;
    const bar = document.getElementById('bar-congestion');
    bar.style.width = barWidth + '%';
    bar.style.background = congestionColor;
}

window.updateInsight = function(msg) {
    const el = document.getElementById('insight-text');
    if(el) el.innerText = msg;
}
