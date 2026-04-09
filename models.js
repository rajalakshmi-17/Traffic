// models.js

class Vehicle {
    constructor(x, y, dirX, dirY, path, type = 'normal') {
        this.pos = new Vector2D(x, y);
        this.vel = new Vector2D(0, 0);
        this.acc = new Vector2D(0, 0);
        this.dir = new Vector2D(dirX, dirY);
        this.path = path; // Array of points to follow
        this.currentPathIdx = 0;
        
        this.width = type === 'bus' ? 30 : 18;
        this.height = type === 'bus' ? 12 : 10;
        this.type = type; // 'normal' or 'bus'
        this.color = type === 'bus' ? '#f97316' : '#60a5fa';
        
        this.maxSpeed = type === 'bus' ? 2 : 3;
        this.maxForce = 0.1;
        
        this.waitTime = 0;
        this.state = 'moving'; // 'moving' or 'waiting'
    }

    update(dt, carsAhead, trafficLight) {
        // Simple car following model & traffic light reaction
        let targetSpeed = this.maxSpeed;
        
        // Stop mechanism
        let stopDistance = Infinity;
        
        // 1. Check traffic light
        if (trafficLight) {
            let distToLight = this.pos.dist(trafficLight.pos);
            // If heading towards a red or yellow light
            if ((trafficLight.state === 'red' || trafficLight.state === 'yellow') && 
                distToLight < 80 && distToLight > 10) {
                // Determine if we are moving towards it (dot product)
                let toLight = new Vector2D(trafficLight.pos.x - this.pos.x, trafficLight.pos.y - this.pos.y).normalize();
                let dot = toLight.x * this.dir.x + toLight.y * this.dir.y;
                if (dot > 0.5) { // Moving towards it
                    stopDistance = distToLight - 10;
                }
            }
        }
        
        // 2. Check cars ahead
        if (carsAhead && carsAhead.length > 0) {
            for(let c of carsAhead) {
                if (c === this) continue;
                let d = this.pos.dist(c.pos);
                // Simple directional check
                let toCar = new Vector2D(c.pos.x - this.pos.x, c.pos.y - this.pos.y).normalize();
                let dot = toCar.x * this.dir.x + toCar.y * this.dir.y;
                if (dot > 0.8 && d < stopDistance && d < 40) {
                    stopDistance = d - 20; // 20 is safe distance
                }
            }
        }

        // Apply braking
        if (stopDistance < 30) {
            targetSpeed = 0;
            this.state = 'waiting';
            this.waitTime += dt;
        } else {
            this.state = 'moving';
        }

        // Path following
        if (this.currentPathIdx < this.path.length) {
            let target = this.path[this.currentPathIdx];
            let d = this.pos.dist(target);
            if (d < 5) {
                this.currentPathIdx++;
            } else {
                let desired = new Vector2D(target.x - this.pos.x, target.y - this.pos.y).normalize().mult(targetSpeed);
                let steer = desired.sub(this.vel);
                
                // Limit force
                if (steer.mag() > this.maxForce) {
                    steer.normalize().mult(this.maxForce);
                }
                this.acc = steer;
            }
        }

        // Apply physics
        this.vel = this.vel.add(this.acc);
        // speed limit
        if (this.vel.mag() > targetSpeed) {
            this.vel = this.vel.normalize().mult(targetSpeed);
            if(targetSpeed === 0) this.vel = new Vector2D(0,0);
        }
        
        this.pos = this.pos.add(this.vel);
        
        // Update direction for drawing
        if (this.vel.magSq() > 0.1) {
            this.dir = new Vector2D(this.vel.x, this.vel.y).normalize();
        }
        
        this.acc = new Vector2D(0,0);
    }
    
    draw(ctx) {
        ctx.save();
        ctx.translate(this.pos.x, this.pos.y);
        ctx.rotate(Math.atan2(this.dir.y, this.dir.x));
        
        // Glow
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width/2, -this.height/2, this.width, this.height);
        
        // Window
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(this.width/4 - 2, -this.height/2 + 2, 4, this.height - 4);
        
        ctx.restore();
    }
}

class TrafficLight {
    constructor(x, y, orientation) {
        this.pos = new Vector2D(x, y);
        this.state = 'red'; // 'green', 'yellow', 'red'
        this.orientation = orientation; // 'N', 'S', 'E', 'W'
        this.timer = 0;
    }

    draw(ctx) {
        ctx.save();
        ctx.translate(this.pos.x, this.pos.y);
        
        ctx.fillStyle = '#333';
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
        
        let color = this.state === 'red' ? '#ef4444' : 
                    this.state === 'yellow' ? '#eab308' : '#22c55e';
                    
        ctx.shadowBlur = 15;
        ctx.shadowColor = color;
        ctx.fillStyle = color;
        
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    }
}
