// main.js

let canvas, simulation, aiAgent;

function init() {
    canvas = document.getElementById('sim-canvas');
    const container = document.querySelector('.simulation-container');
    
    // Set canvas dimensions to match container
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;

    // Handle resize
    window.addEventListener('resize', () => {
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
        if(simulation) {
            simulation.width = canvas.width;
            simulation.height = canvas.height;
            simulation.setupScenario();
        }
    });

    aiAgent = new TrafficAI();
    simulation = new Simulation(canvas, aiAgent);
    
    initUI(simulation, aiAgent);

    // Initial message
    setTimeout(() => {
        if(window.updateInsight) updateInsight("AI Training started. Q-tables initialized.");
    }, 1000);

    // Start loop
    requestAnimationFrame(gameLoop);
}

let lastTime = 0;
function gameLoop(timestamp) {
    let dt = timestamp - lastTime;
    lastTime = timestamp;

    // We cap dt to avoid huge jumps
    if (dt > 100) dt = 100;

    // Update state
    simulation.update();
    
    // Update dashboard/stats (every roughly 60 frames)
    if(timestamp % 60 < 10) {
        updateStatsUI(simulation);
    }

    // Render
    simulation.render();

    requestAnimationFrame(gameLoop);
}

// Start when document is loaded
window.addEventListener('load', init);
