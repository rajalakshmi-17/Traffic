// ai.js

class TrafficAI {
    constructor() {
        this.qTable = new Map(); // State -> [Q(action0), Q(action1)]
        this.learningRate = 0.1;
        this.discountFactor = 0.9;
        this.epsilon = 0.1; // exploration rate
        this.rewardHistory = [];
        this.enabled = true;
    }

    getState(queueNS, queueEW) {
        // Discretize the state to keep Q-table small
        // Queues: 0 (empty), 1 (low: 1-3), 2 (med: 4-7), 3 (high: >7)
        const categorize = (q) => q === 0 ? 0 : q <= 3 ? 1 : q <= 7 ? 2 : 3;
        return `${categorize(queueNS)}_${categorize(queueEW)}`;
    }

    getQValue(state, action) {
        if (!this.qTable.has(state)) {
            this.qTable.set(state, [0, 0]); // Init Q-values for 0: keep, 1: switch
        }
        return this.qTable.get(state)[action];
    }

    chooseAction(state) {
        if (!this.enabled) return 0; // Baseline: Fixed timing logic (handled elsewhere)

        if (Math.random() < this.epsilon) {
            // Explore
            return Math.random() < 0.5 ? 0 : 1;
        } else {
            // Exploit
            const qKeep = this.getQValue(state, 0);
            const qSwitch = this.getQValue(state, 1);
            return qSwitch > qKeep ? 1 : 0;
        }
    }

    updateQValue(state, action, reward, nextState) {
        if (!this.enabled) return;

        const maxNextQ = Math.max(this.getQValue(nextState, 0), this.getQValue(nextState, 1));
        const currentQ = this.getQValue(state, action);
        
        const newQ = currentQ + this.learningRate * (reward + this.discountFactor * maxNextQ - currentQ);
        const stateVals = this.qTable.get(state);
        stateVals[action] = newQ;
        
        this.qTable.set(state, stateVals);
        this.rewardHistory.push(reward);
        if(this.rewardHistory.length > 50) this.rewardHistory.shift();
    }
    
    getAverageReward() {
        if(this.rewardHistory.length === 0) return 0;
        let sum = this.rewardHistory.reduce((a, b) => a + b, 0);
        return sum / this.rewardHistory.length;
    }
}
