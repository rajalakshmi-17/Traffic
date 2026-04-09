// simulation.js

class Junction {
    constructor(x, y, aiAgent) {
        this.x = x; 
        this.y = y;
        this.aiAgent = aiAgent;
        
        this.signals = {
            N: new TrafficLight(x - 15, y - 40, 'N'),
            S: new TrafficLight(x + 15, y + 40, 'S'),
            E: new TrafficLight(x + 40, y - 15, 'E'),
            W: new TrafficLight(x - 40, y + 15, 'W')
        };
        
        this.phase = 0; 
        this.phaseTimer = 0;
        this.lastState = '0_0';
        this.lastAction = 0;
        this.ticksSinceSwitch = 0;
        
        this.qNS = 0;
        this.qEW = 0;
    }

    update(dt, vehicles, isNetworkMode) {
        this.phaseTimer += dt;
        this.ticksSinceSwitch += dt;
        
        this.qNS = 0;
        this.qEW = 0;
        
        for (let v of vehicles) {
            if (v.state === 'waiting') {
                if (v.pos.x > this.x - 30 && v.pos.x < this.x + 30 && Math.abs(v.pos.y - this.y) < 150) this.qNS++;
                if (v.pos.y > this.y - 30 && v.pos.y < this.y + 30 && Math.abs(v.pos.x - this.x) < 150) this.qEW++;
            }
        }

        if (this.aiAgent.enabled) {
            if ((this.phase === 0 || this.phase === 1) && this.ticksSinceSwitch > 60) {
                const currentState = this.aiAgent.getState(this.qNS, this.qEW);
                const action = this.aiAgent.chooseAction(currentState);
                
                const reward = -((this.qNS + this.qEW) * 0.5); 
                this.aiAgent.updateQValue(this.lastState, this.lastAction, reward, currentState);
                
                this.lastState = currentState;
                this.lastAction = action;

                if (action === 1) { // Switch
                    this.phase = this.phase === 0 ? 2 : 3;
                    this.phaseTimer = 0;
                    this.ticksSinceSwitch = 0;
                }
            }
        } else {
            if (this.phase === 0 && this.phaseTimer > 200) { this.phase = 2; this.phaseTimer = 0; }
            if (this.phase === 1 && this.phaseTimer > 200) { this.phase = 3; this.phaseTimer = 0; }
        }

        if (this.phase === 2 && this.phaseTimer > 60) { this.phase = 1; this.phaseTimer = 0; this.ticksSinceSwitch = 0; }
        if (this.phase === 3 && this.phaseTimer > 60) { this.phase = 0; this.phaseTimer = 0; this.ticksSinceSwitch = 0; }

        this.updateSignals();
    }

    updateSignals() {
        if (this.phase === 0) {
            this.signals.N.state = 'green'; this.signals.S.state = 'green';
            this.signals.E.state = 'red'; this.signals.W.state = 'red';
        } else if (this.phase === 1) {
            this.signals.N.state = 'red'; this.signals.S.state = 'red';
            this.signals.E.state = 'green'; this.signals.W.state = 'green';
        } else if (this.phase === 2) {
            this.signals.N.state = 'yellow'; this.signals.S.state = 'yellow';
            this.signals.E.state = 'red'; this.signals.W.state = 'red';
        } else if (this.phase === 3) {
            this.signals.N.state = 'red'; this.signals.S.state = 'red';
            this.signals.E.state = 'yellow'; this.signals.W.state = 'yellow';
        }
    }

    draw(ctx) {
        for(let s in this.signals) {
            this.signals[s].draw(ctx);
        }
    }
}

class Simulation {
    constructor(canvas, aiAgent) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.width = canvas.width;
        this.height = canvas.height;
        
        this.aiAgent = aiAgent;
        this.vehicles = [];
        this.junctions = [];
        this.paths = {};
        
        this.cx = this.width / 2;
        this.cy = this.height / 2;
        this.roadWidth = 60;
        
        this.totalSpawned = 0;
        this.avgWaitTime = 0;
        this.stats = { queues: { NS: 0, EW: 0 } };
        
        this.spawnRate = 0.02;
        this.simSpeed = 1;
        this.busesEnabled = true;
        this.isNetworkMode = false;

        this.setupScenario();
    }
    
    setNetworkMode(enabled) {
        this.isNetworkMode = enabled;
        this.setupScenario();
        this.vehicles = [];
    }

    setupScenario() {
        this.cx = this.width / 2;
        this.cy = this.height / 2;
        
        this.junctions = [];
        const offset = 15;
        
        if (!this.isNetworkMode) {
            this.junctions.push(new Junction(this.cx, this.cy, this.aiAgent));
            this.paths = {
                N_to_S: [new Vector2D(this.cx - offset, -50), new Vector2D(this.cx - offset, this.height + 50)],
                S_to_N: [new Vector2D(this.cx + offset, this.height + 50), new Vector2D(this.cx + offset, -50)],
                E_to_W: [new Vector2D(this.width + 50, this.cy - offset), new Vector2D(-50, this.cy - offset)],
                W_to_E: [new Vector2D(-50, this.cy + offset), new Vector2D(this.width + 50, this.cy + offset)]
            };
        } else {
            const x1 = this.width / 3;
            const x2 = (this.width / 3) * 2;
            const y1 = this.height / 3;
            const y2 = (this.height / 3) * 2;
            
            this.junctions.push(new Junction(x1, y1, this.aiAgent));
            this.junctions.push(new Junction(x2, y1, this.aiAgent));
            this.junctions.push(new Junction(x1, y2, this.aiAgent));
            this.junctions.push(new Junction(x2, y2, this.aiAgent));
            
            this.paths = {
                V1_N_to_S: [new Vector2D(x1 - offset, -50), new Vector2D(x1 - offset, this.height + 50)],
                V1_S_to_N: [new Vector2D(x1 + offset, this.height + 50), new Vector2D(x1 + offset, -50)],
                V2_N_to_S: [new Vector2D(x2 - offset, -50), new Vector2D(x2 - offset, this.height + 50)],
                V2_S_to_N: [new Vector2D(x2 + offset, this.height + 50), new Vector2D(x2 + offset, -50)],
                
                H1_E_to_W: [new Vector2D(this.width + 50, y1 - offset), new Vector2D(-50, y1 - offset)],
                H1_W_to_E: [new Vector2D(-50, y1 + offset), new Vector2D(this.width + 50, y1 + offset)],
                H2_E_to_W: [new Vector2D(this.width + 50, y2 - offset), new Vector2D(-50, y2 - offset)],
                H2_W_to_E: [new Vector2D(-50, y2 + offset), new Vector2D(this.width + 50, y2 + offset)]
            };
        }
    }

    spawnVehicle() {
        if (Math.random() > this.spawnRate * this.simSpeed) return;
        
        const type = (this.busesEnabled && Math.random() < 0.1) ? 'bus' : 'normal';
        const routeKeys = Object.keys(this.paths);
        const route = routeKeys[Math.floor(Math.random() * routeKeys.length)];
        
        const path = this.paths[route];
        let startDirX = Object.is(path[0].x, path[1].x) ? 0 : (path[1].x > path[0].x ? 1 : -1);
        let startDirY = Object.is(path[0].y, path[1].y) ? 0 : (path[1].y > path[0].y ? 1 : -1);
        
        let v = new Vehicle(path[0].x, path[0].y, startDirX, startDirY, path, type);
        this.vehicles.push(v);
        this.totalSpawned++;
    }

    drawRoad(x, y, w, h, isVertical) {
        this.ctx.fillStyle = '#1e293b';
        if (isVertical) {
            this.ctx.fillRect(x - this.roadWidth/2, 0, this.roadWidth, this.height);
        } else {
            this.ctx.fillRect(0, y - this.roadWidth/2, this.width, this.roadWidth);
        }
        
        this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        this.ctx.lineWidth = 2;
        this.ctx.setLineDash([15, 10]);
        
        this.ctx.beginPath();
        if (isVertical) {
            this.ctx.moveTo(x, 0); this.ctx.lineTo(x, this.height);
        } else {
            this.ctx.moveTo(0, y); this.ctx.lineTo(this.width, y);
        }
        this.ctx.stroke();
        this.ctx.setLineDash([]);
    }

    drawLinesForJunction(x, y) {
        this.ctx.strokeStyle = '#cbd5e1';
        this.ctx.lineWidth = 4;
        this.ctx.beginPath();
        this.ctx.moveTo(x - this.roadWidth/2, y - this.roadWidth/2 - 2);
        this.ctx.lineTo(x, y - this.roadWidth/2 - 2);
        this.ctx.moveTo(x, y + this.roadWidth/2 + 2);
        this.ctx.lineTo(x + this.roadWidth/2, y + this.roadWidth/2 + 2);
        this.ctx.moveTo(x + this.roadWidth/2 + 2, y - this.roadWidth/2);
        this.ctx.lineTo(x + this.roadWidth/2 + 2, y);
        this.ctx.moveTo(x - this.roadWidth/2 - 2, y);
        this.ctx.lineTo(x - this.roadWidth/2 - 2, y + this.roadWidth/2);
        this.ctx.stroke();
        
        if (this.isNetworkMode) {
             this.ctx.strokeStyle = '#eab308';
             this.ctx.lineWidth = 2;
             this.ctx.setLineDash([10, 10]);
             this.ctx.strokeRect(x - this.roadWidth/2, y - this.roadWidth/2, this.roadWidth, this.roadWidth);
             this.ctx.setLineDash([]);
        }
    }

    drawRoads() {
        if (!this.isNetworkMode) {
            this.drawRoad(this.cx, 0, this.width, this.height, true);
            this.drawRoad(0, this.cy, this.width, this.height, false);
            // clear intersection cross lines
            this.ctx.fillStyle = '#1e293b';
            this.ctx.fillRect(this.cx - this.roadWidth/2, this.cy - this.roadWidth/2, this.roadWidth, this.roadWidth);
            this.drawLinesForJunction(this.cx, this.cy);
        } else {
            const x1 = this.width / 3;
            const x2 = (this.width / 3) * 2;
            const y1 = this.height / 3;
            const y2 = (this.height / 3) * 2;
            
            this.drawRoad(x1, 0, this.width, this.height, true);
            this.drawRoad(x2, 0, this.width, this.height, true);
            this.drawRoad(0, y1, this.width, this.height, false);
            this.drawRoad(0, y2, this.width, this.height, false);
            
            this.ctx.fillStyle = '#1e293b';
            this.ctx.fillRect(x1 - this.roadWidth/2, y1 - this.roadWidth/2, this.roadWidth, this.roadWidth);
            this.ctx.fillRect(x2 - this.roadWidth/2, y1 - this.roadWidth/2, this.roadWidth, this.roadWidth);
            this.ctx.fillRect(x1 - this.roadWidth/2, y2 - this.roadWidth/2, this.roadWidth, this.roadWidth);
            this.ctx.fillRect(x2 - this.roadWidth/2, y2 - this.roadWidth/2, this.roadWidth, this.roadWidth);

            this.drawLinesForJunction(x1, y1);
            this.drawLinesForJunction(x2, y1);
            this.drawLinesForJunction(x1, y2);
            this.drawLinesForJunction(x2, y2);
        }
    }

    update() {
        for(let s = 0; s < this.simSpeed; s++) {
            this.spawnVehicle();
            
            let totalQNS = 0;
            let totalQEW = 0;

            for(let j of this.junctions) {
                j.update(1, this.vehicles, this.isNetworkMode);
                totalQNS += j.qNS;
                totalQEW += j.qEW;
            }
            
            this.stats.queues.NS = totalQNS;
            this.stats.queues.EW = totalQEW;
            
            let totalWait = 0;
            for (let i = this.vehicles.length - 1; i >= 0; i--) {
                let v = this.vehicles[i];
                
                let activeLight = null;
                let closestDist = Infinity;
                
                let targetLights = [];
                if(v.dir.y > 0.5) targetLights = this.junctions.map(j => j.signals.N);
                else if(v.dir.y < -0.5) targetLights = this.junctions.map(j => j.signals.S);
                else if(v.dir.x > 0.5) targetLights = this.junctions.map(j => j.signals.W);
                else if(v.dir.x < -0.5) targetLights = this.junctions.map(j => j.signals.E);
                
                for(let l of targetLights) {
                    let toLight = new Vector2D(l.pos.x - v.pos.x, l.pos.y - v.pos.y);
                    let dot = toLight.x * v.dir.x + toLight.y * v.dir.y;
                    if(dot > 0) {
                        let d = v.pos.dist(l.pos);
                        if(d < closestDist && d < 100) {
                            closestDist = d;
                            activeLight = l;
                        }
                    }
                }

                v.update(1, this.vehicles, activeLight);
                totalWait += v.waitTime;

                if (v.pos.x < -100 || v.pos.x > this.width + 100 || v.pos.y < -100 || v.pos.y > this.height + 100) {
                    this.vehicles.splice(i, 1);
                }
            }
            
            if (this.vehicles.length > 0) {
                this.avgWaitTime = totalWait / this.vehicles.length;
            } else {
                this.avgWaitTime = 0;
            }
        }
    }

    render() {
        this.ctx.clearRect(0, 0, this.width, this.height);
        this.drawRoads();
        
        for(let j of this.junctions) {
            j.draw(this.ctx);
        }

        for (let v of this.vehicles) {
            v.draw(this.ctx);
        }
    }
}
