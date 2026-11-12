/* Présentation du scénario ; les formules conventionnelles restent dans core.js. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'));
    else root.CapsoPilotage = factory(root.CapsoCore);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (core) {
    'use strict';
    function windowSchedule(schedule, mode, week = 0) {
        return mode === '7J' ? schedule.slice(week * 7, week * 7 + 7) : schedule.slice(0, 14);
    }
    function inspect(schedule, mode, week = 0, config = core.DEFAULT_CONFIG) {
        const visible = windowSchedule(schedule, mode, week);
        const stats = core.analyze(visible, mode, config);
        const weeks = mode === '7J' ? [visible] : [visible.slice(0, 7), visible.slice(7, 14)];
        const weeklyTotals = weeks.map(days => days.reduce((sum, h) => sum + h, 0));
        const over48 = weeklyTotals.some(h => h > 48);
        const has50 = stats.h50 > 0;
        return {...stats, weeklyTotals, over48, has50,
            flexible: stats.h25 > 0 && !has50,
            priority: over48 ? 3 : has50 ? 2 : stats.h25 > 0 ? 1 : 0,
            fallback: mode === '14J' && over48};
    }
    function compare(agent, mode, week = 0, config = core.DEFAULT_CONFIG) {
        const before = inspect(agent.schedule, mode, week, config);
        const after = inspect(core.scenarioSchedule(agent), mode, week, config);
        return {before, after, delta: Object.fromEntries(['total', 'h25', 'h50', 'cost'].map(k => [k, after[k] - before[k]]))};
    }
    function matches(stats, filter) {
        return filter === 'ALL' || filter === 'OVER48' && stats.over48 || filter === 'HS50' && stats.has50 ||
            filter === 'HS25' && stats.flexible || filter === 'NONE' && !stats.h25 && !stats.h50;
    }
    function simulationCount(agents) {
        return agents.reduce((sum, agent) => sum + agent.schedule.filter((_, index) => core.dayState(agent, index, 0).status === 'SIMULATED').length, 0);
    }
    function resetSimulations(agents) {
        return agents.map(agent => ({...agent, tactical: [...agent.schedule], simulatedDays: agent.schedule.map(() => false)}));
    }
    return {windowSchedule, inspect, compare, matches, simulationCount, resetSimulations};
});
