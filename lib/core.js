/* CapsoTime: noyau pur, partagé entre le navigateur et les tests Node. */
(function (root, factory) {
    if (typeof module === 'object' && module.exports) module.exports = factory();
    else root.CapsoCore = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
    'use strict';
    const WEEK_OVERTIME_START = 35;
    const WEEK_OVERTIME_50_START = 43;
    const FORTNIGHT_OVERTIME_START = 70;
    const FORTNIGHT_OVERTIME_50_START = 86;
    const WEEKLY_LIMIT = 48;
    const DEFAULT_CONFIG = {
        RATE: 12.79,
        CHARGES: 1.42,
        EFFECTIVE_DATE: '',
        LIMITS_7J: { ORANGE: 39, RED: WEEK_OVERTIME_50_START },
        LIMITS_14J: { ORANGE: FORTNIGHT_OVERTIME_START, RED: FORTNIGHT_OVERTIME_50_START }
    };

    function sumHours(durations) {
        // Keep binary rounding noise from crossing an exact whole-hour boundary.
        let total = 0;
        let correction = 0;
        for (const duration of durations) {
            const adjusted = duration - correction;
            const next = total + adjusted;
            correction = (next - total) - adjusted;
            total = next;
        }
        const wholeHour = Math.round(total);
        return Math.abs(total - wholeHour) <= Math.abs(total) * Number.EPSILON ? wholeHour : total;
    }

    function overtime(hours, start, start50) {
        return {
            h25: Math.max(0, Math.min(hours, start50) - start),
            h50: Math.max(0, hours - start50)
        };
    }

    function overtimeCosts(h25, h50, config) {
        const costPerHour = config.RATE * config.CHARGES;
        return {
            cost: (h25 * 1.25 + h50 * 1.50) * costPerHour,
            premiumCost: (h25 * 0.25 + h50 * 0.50) * costPerHour
        };
    }

    const Utils = {
        fmtHours(dec) {
            if (typeof dec !== 'number' || !Number.isFinite(dec) || dec < 0) return '—';
            const minutes = Math.round(dec * 60);
            return `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, '0')}`;
        },
        calcWeekCost(hours, config = DEFAULT_CONFIG) {
            const {h25, h50} = overtime(hours, WEEK_OVERTIME_START, WEEK_OVERTIME_50_START);
            return {h25, h50, ...overtimeCosts(h25, h50, config)};
        },
        analyze(schedule, viewMode, config = DEFAULT_CONFIG) {
            const weekly = viewMode === '7J';
            const w1 = sumHours(schedule.slice(0, 7));
            const w2 = weekly ? 0 : sumHours(schedule.slice(7, 14));
            const total = sumHours([w1, w2]);
            const limits = weekly ? config.LIMITS_7J : config.LIMITS_14J;
            const status = total > limits.RED ? 'RED' : total >= limits.ORANGE ? 'ORANGE' : 'GREEN';
            if (weekly) return {total, ...Utils.calcWeekCost(w1, config), status};
            if (w1 > WEEKLY_LIMIT || w2 > WEEKLY_LIMIT) {
                const first = Utils.calcWeekCost(w1, config);
                const second = Utils.calcWeekCost(w2, config);
                const h25 = first.h25 + second.h25;
                const h50 = first.h50 + second.h50;
                return {total, h25, h50, ...overtimeCosts(h25, h50, config), status};
            }
            const {h25, h50} = overtime(total, FORTNIGHT_OVERTIME_START, FORTNIGHT_OVERTIME_50_START);
            return {total, h25, h50, ...overtimeCosts(h25, h50, config), status};
        }
    };

    const LIMITS = Object.freeze({textChars: 2_000_000, rows: 10_000, agents: 500, duration: 10_000});
    const LABELS_7J = ['LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM', 'DIM'];
    const LABELS_14J = ['L1', 'M1', 'M1', 'J1', 'V1', 'S1', 'D1', 'L2', 'M2', 'M2', 'J2', 'V2', 'S2', 'D2'];
    const normalize = value => String(value).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s_.-]/g, '');
    const nameKey = value => value.normalize('NFC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('fr');
    const nameHeaders = ['nom', 'nomprenom', 'collaborateur', 'salarie'];
    const idHeaders = ['matricule', 'identifiant', 'id'];
    const durationHeaders = ['duree', 'heures', 'temps'];

    function parseDuration(value) {
        const text = String(value).trim();
        if (!text) return {value: null};
        let hours;
        if (/^\d{1,4}:[0-5]\d$/.test(text)) {
            const [h, m] = text.split(':').map(Number);
            hours = h + m / 60;
        } else if (/^\d+(?:[.,]\d+)?$/.test(text)) hours = Number(text.replace(',', '.'));
        else return {error: `Durée « ${text.slice(0, 60)} » invalide : utiliser 7,5, 7.5 ou 07:30.`};
        if (!Number.isFinite(hours) || hours < 0 || hours > LIMITS.duration) {
            return {error: 'Durée hors limite technique (0 à 10 000 heures par cellule).'};
        }
        return {value: hours};
    }

    function calendarDate(text) {
        let match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
        let year, month, day;
        if (match) [, day, month, year] = match.map(Number);
        else {
            match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
            if (!match) return null;
            [, year, month, day] = match.map(Number);
        }
        if (year < 100 || year > 9999) return null;
        const time = Date.UTC(year, month - 1, day);
        const date = new Date(time);
        if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
        return time / 86400000;
    }

    function parseEconomicParameters({rate, charges, effectiveDate}) {
        const positiveDecimal = value => {
            const text = value.trim();
            if (!/^\d+(?:[.,]\d+)?(?:e[+-]?\d+)?$/i.test(text)) return NaN;
            return Number(text.replace(',', '.'));
        };
        const RATE = positiveDecimal(rate);
        const CHARGES = positiveDecimal(charges);
        const maxCost = RATE * CHARGES * (1.5 * 14 * LIMITS.duration * LIMITS.agents);
        if (!(RATE > 0 && CHARGES > 0 && maxCost > 0 && Number.isFinite(maxCost))) return null;
        if (effectiveDate && (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveDate) || calendarDate(effectiveDate) === null)) return null;
        return {RATE, CHARGES, EFFECTIVE_DATE: effectiveDate};
    }
    const isoDate = ordinal => new Date(ordinal * 86400000).toISOString().slice(0, 10);
    const mondayOf = ordinal => ordinal - ((new Date(ordinal * 86400000).getUTCDay() + 6) % 7);

    function detectDelimiter(text) {
        const counts = {'\t': 0, ';': 0, ',': 0};
        let quoted = false;
        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (ch === '"') {
                if (quoted && text[i + 1] === '"') i++;
                else quoted = !quoted;
            } else if (!quoted) {
                if (ch === '\n' || ch === '\r') break;
                if (ch in counts) counts[ch]++;
            }
        }
        // A French decimal comma never overrides an explicit tab or semicolon.
        return counts['\t'] ? '\t' : counts[';'] ? ';' : counts[','] ? ',' : null;
    }

    function csvRows(text, delimiter) {
        const rows = [];
        let fields = [], value = '', quoted = false, closed = false, line = 1, start = 1;
        const finishField = () => {fields.push(value); value = ''; closed = false;};
        const finishRow = () => {
            finishField();
            if (fields.some(cell => cell.trim())) rows.push({line: start, fields});
            fields = []; start = line + 1;
        };
        for (let i = 0; i < text.length; i++) {
            const ch = text[i];
            if (quoted) {
                if (ch === '"') {
                    if (text[i + 1] === '"') {value += '"'; i++;}
                    else {quoted = false; closed = true;}
                } else {value += ch; if (ch === '\n') line++;}
            } else if (ch === delimiter) finishField();
            else if (ch === '\r' || ch === '\n') {
                if (ch === '\r' && text[i + 1] === '\n') i++;
                finishRow(); line++;
            } else if (ch === '"') {
                if (value.length || closed) throw new Error(`Ligne ${line} : guillemet CSV inattendu.`);
                quoted = true;
            } else {
                if (closed && !/\s/.test(ch)) throw new Error(`Ligne ${line} : caractères après un champ entre guillemets.`);
                if (!closed) value += ch;
            }
        }
        if (quoted) throw new Error(`Ligne ${start} : guillemet CSV non fermé.`);
        finishRow();
        return rows;
    }

    function parseImport(input, options = {}) {
        const report = {agents: [], errors: [], pending: [], warnings: [], periodStart: null,
            periodDays: options.periodDays === 7 ? 7 : 14, missingCount: 0, format: null, canImport: false};
        const error = (line, code, message) => report.errors.push({line, code, message});
        if (typeof input !== 'string' || !input.trim()) {error(0, 'EMPTY', 'Aucune donnée à importer.'); return report;}
        if (input.length > LIMITS.textChars) {error(0, 'LIMIT', 'Texte trop volumineux : maximum 2 000 000 caractères.'); return report;}
        // Do not trim the whole CSV: trailing tabs are real empty cells.
        const text = input.replace(/^\uFEFF/, '').replace(/^(?:[ \t]*\r?\n)+/, '');
        const delimiter = detectDelimiter(text);
        let rows;
        try {
            rows = delimiter ? csvRows(text, delimiter) : text.split(/\r?\n/).map((line, i) => ({line:i + 1, fields:[line]})).filter(row => row.fields[0].trim());
        } catch (err) {error(0, 'CSV', err.message); return report;}
        if (rows.length > LIMITS.rows) {error(0, 'LIMIT', 'Trop de lignes : maximum 10 000.'); return report;}
        const first = rows[0].fields.map(cell => normalize(cell.trim()));
        const header = first.some(cell => nameHeaders.includes(cell)) &&
            (first.includes('date') || first.some(cell => ['lun', 'lundi', 'l1'].includes(cell)) || first.includes('total'));
        if (header && first.some(cell => cell.startsWith('total'))) {
            error(rows[0].line, 'CONSULTATION', 'Ce CSV est un export de consultation, pas une sauvegarde réimportable. Utiliser les données sources sans colonne Total.'); return report;
        }
        if (delimiter === ',' && !header) {
            error(1, 'CSV', 'Séparateur virgule ambigu : utiliser des tabulations ou des points-virgules, ou un CSV avec en-tête.'); return report;
        }
        const nameIndex = header ? first.findIndex(cell => nameHeaders.includes(cell)) : 0;
        const idIndex = header ? first.findIndex(cell => idHeaders.includes(cell)) : -1;
        const dateIndex = header ? first.indexOf('date') : -1;
        const durationIndex = header ? first.findIndex(cell => durationHeaders.includes(cell)) : -1;
        if (header && dateIndex >= 0 && durationIndex < 0) {
            error(1, 'HEADER', 'Liste datée : colonnes Nom, Date et Durée requises.'); return report;
        }
        const entries = [];
        const horizontal = [];
        const dataRows = header ? rows.slice(1) : rows;
        const dated = dateIndex >= 0 || (!delimiter && /\b\d{2}\/\d{2}\/\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/.test(text));
        report.format = dated ? 'dated' : 'horizontal';
        if (header && !dated) {
            const dayCells = first.filter((_, i) => i !== nameIndex && i !== idIndex);
            const longDays = ['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
            const valid7 = dayCells.length === 7 && dayCells.every((v, i) => v === normalize(LABELS_7J[i]) || v === longDays[i]);
            const valid14 = dayCells.length === 14 && dayCells.every((v, i) => v === normalize(LABELS_14J[i]));
            if (!valid7 && !valid14) {error(1, 'HEADER', 'En-tête non reconnu : attendre LUN à DIM ou L1 à D2, dans cet ordre.'); return report;}
        }
        for (const row of dataRows) {
            if (header && row.fields.length === first.length && row.fields.every((cell, i) => normalize(cell.trim()) === first[i])) {
                report.warnings.push(`Ligne ${row.line} : en-tête répété reconnu et ignoré.`);
                continue;
            }
            let name, sourceId = '', values, dateText;
            if (dated && !delimiter) {
                if (/^(nom|collaborateur|salari[eé])\s+date\s+(dur[eé]e|heures|temps)$/i.test(row.fields[0].trim())) continue;
                const match = /^(.+?)\s+(\d{2}\/\d{2}\/\d{4}|\d{4}-\d{2}-\d{2})\s+(\S+)\s*$/.exec(row.fields[0].trim());
                if (!match) {error(row.line, 'ROW', 'Ligne non reconnue : attendre Nom JJ/MM/AAAA HH:MM.'); continue;}
                [, name, dateText] = match; values = [match[3]];
            } else {
                const fields = row.fields;
                if (!delimiter) {error(row.line, 'ROW', 'Séparer les colonnes par tabulations ou points-virgules.'); continue;}
                if (header && fields.length !== first.length) {error(row.line, 'ROW', 'Nombre de colonnes différent de l’en-tête.'); continue;}
                name = fields[nameIndex];
                if (idIndex >= 0) sourceId = fields[idIndex].trim();
                if (idIndex >= 0 && !sourceId) {error(row.line, 'IDENTITY', 'Matricule vide : renseigner chaque identifiant.'); continue;}
                if (dated) {dateText = fields[dateIndex].trim(); values = [fields[durationIndex]];}
                else values = fields.filter((_, i) => i !== nameIndex && i !== idIndex);
            }
            name = String(name || '').trim().replace(/\s+/g, ' ');
            if (!name || name.length > 200 || sourceId.length > 100) {error(row.line, 'IDENTITY', 'Nom requis (200 caractères maximum), matricule de 100 caractères maximum.'); continue;}
            if (!dated && (values.length < 7 || values.length > 14)) {error(row.line, 'ROW', 'Prévoir de 7 à 14 cellules de durée, y compris les cellules vides ; les journées restantes nécessitent une confirmation.'); continue;}
            if (!dated && values.length > report.periodDays) {error(row.line, 'PERIOD', `Cette ligne contient ${values.length} jours pour une période de ${report.periodDays} jours.`); continue;}
            const durations = values.map(parseDuration);
            let invalid = false;
            durations.forEach((duration, i) => {if (duration.error) {error(row.line, 'DURATION', `Cellule ${i + 1} : ${duration.error}`); invalid = true;}});
            if (invalid) continue;
            const key = sourceId ? `id:${sourceId}` : `name:${nameKey(name)}`;
            const item = {key, name, sourceId, line:row.line, values:durations.map(duration => duration.value)};
            if (dated) {
                const ordinal = calendarDate(dateText);
                if (ordinal === null) {error(row.line, 'DATE', `Date inexistante ou invalide : ${dateText}.`); continue;}
                entries.push({...item, ordinal});
            } else horizontal.push(item);
        }
        if (dated && entries.length) {
            const proposed = mondayOf(Math.min(...entries.map(item => item.ordinal)));
            const start = proposed;
            report.periodStart = isoDate(start);
            if (!options.confirmPeriod) report.pending.push('period');
            const groups = new Map();
            for (const item of entries) {
                const day = item.ordinal - start;
                if (day < 0 || day >= report.periodDays) {error(item.line, 'PERIOD', `${item.name} : date ${isoDate(item.ordinal)} hors période (${report.periodStart}, ${report.periodDays} jours).`); continue;}
                if (!groups.has(item.key)) groups.set(item.key, {...item, schedule:Array(report.periodDays).fill(null), seen:new Set()});
                const group = groups.get(item.key);
                if (group.name !== item.name) {error(item.line, 'IDENTITY', 'Un même matricule est associé à plusieurs noms.'); continue;}
                if (group.seen.has(day)) {
                    // Without a stable ID, multiple entries could be shifts OR homonyms.
                    if (!item.sourceId) {error(item.line, 'IDENTITY', `${item.name} : plusieurs lignes le même jour, homonyme ou pointages multiples. Fournir un matricule ou un total quotidien vérifié.`); continue;}
                    if (item.values[0] === null || group.schedule[day] === null) {error(item.line, 'DURATION', 'Impossible d’additionner un pointage vide.'); continue;}
                    const sum = group.schedule[day] + item.values[0];
                    if (!Number.isFinite(sum) || sum > LIMITS.duration) {error(item.line, 'DURATION', 'Total quotidien hors limite technique de 10 000 heures.'); continue;}
                    group.schedule[day] = sum;
                } else {group.schedule[day] = item.values[0]; group.seen.add(day);}
            }
            horizontal.push(...Array.from(groups.values(), group => ({...group, values:group.schedule})));
        }
        const seenKeys = new Set();
        for (const item of horizontal) {
            if (seenKeys.has(item.key)) {error(item.line, 'IDENTITY', `${item.name} : nom ou matricule répété. Fournir des matricules distincts pour les homonymes.`); continue;}
            seenKeys.add(item.key);
            const values = Array.from({length:report.periodDays}, (_, i) => item.values[i] === undefined ? null : item.values[i]);
            report.missingCount += values.filter(value => value === null).length;
            const schedule = Array.from({length:14}, (_, i) => i >= report.periodDays ? 0 : values[i]);
            report.agents.push({id:`import-${report.agents.length}`, name:item.name, sourceId:item.sourceId, schedule, tactical:[...schedule]});
        }
        if (!report.agents.length && !report.errors.length) error(0, 'EMPTY', 'Aucune ligne de données reconnue.');
        if (report.agents.length > LIMITS.agents) error(0, 'LIMIT', 'Trop de collaborateurs : maximum 500.');
        if (report.missingCount) {
            error(0, 'MISSING', `${report.missingCount} cellule(s) ou journée(s) sans durée : toutes les durées de la période sont obligatoires. Renseigner explicitement zéro lorsqu’il est connu.`);
        }
        if (report.agents.some(item => !item.sourceId)) error(0, 'IDENTITY', 'Matricule obligatoire pour chaque collaborateur. Les noms seuls ne permettent pas de distinguer les homonymes.');
        report.canImport = report.errors.length === 0 && report.pending.length === 0 && report.agents.length > 0;
        return report;
    }

    function isSimulatedDay(agent, index) {
        return agent.simulatedDays ? agent.simulatedDays[index] === true : agent.tactical[index] !== agent.schedule[index];
    }
    function dayState(agent, index, pivot) {
        // The cursor only classifies untouched imports. It never promotes a simulation.
        if (isSimulatedDay(agent, index)) return {value:agent.tactical[index], status:'SIMULATED'};
        return {value:agent.schedule[index], status:index <= pivot ? 'REALIZED' : 'PLANNED'};
    }
    function setSimulatedHours(agent, index, hours) {
        if (!Number.isInteger(index) || index < 0 || index >= agent.schedule.length ||
            typeof hours !== 'number' || !Number.isFinite(hours) || hours < 0 || hours > LIMITS.duration) {
            throw new Error('Modification simulée invalide.');
        }
        const tactical = [...agent.tactical];
        const simulatedDays = agent.schedule.map((_, day) => isSimulatedDay(agent, day));
        tactical[index] = hours;
        simulatedDays[index] = true; // Explicit intent, even for zero or the original value.
        return {...agent, tactical, simulatedDays};
    }
    function scenarioSchedule(agent) {
        return agent.schedule.map((value, index) => isSimulatedDay(agent, index) ? agent.tactical[index] : value);
    }
    function csvField(value, protectFormula = false) {
        let text = String(value);
        if (protectFormula && /^[\u0000-\u0020]*[=+\-@]|^[\t\r\n]/.test(text)) text = "'" + text;
        return /[;"\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
    }
    function exportCSV(agents, viewMode, config = DEFAULT_CONFIG, schedules) {
        const labels = viewMode === '7J' ? LABELS_7J : LABELS_14J;
        const rows = [['Nom', ...labels, 'Total'].join(';')];
        agents.forEach((agent, index) => {
            const schedule = schedules ? schedules[index] : scenarioSchedule(agent);
            if (schedule.some(value => typeof value !== 'number' || !Number.isFinite(value) || value < 0)) throw new Error('Scénario invalide : export interrompu.');
            const stats = Utils.analyze(schedule, viewMode, config);
            const durations = schedule.slice(0, labels.length).map(value => value.toString().replace('.', ','));
            rows.push([csvField(agent.name, true), ...durations, stats.total.toString().replace('.', ',')].join(';'));
        });
        return '\uFEFF' + rows.join('\r\n');
    }

    return {...Utils, DEFAULT_CONFIG, LIMITS, LABELS_7J, LABELS_14J, WEEKLY_LIMIT, sumHours, parseImport, parseDuration, parseEconomicParameters, calendarDate, dayState, setSimulatedHours, scenarioSchedule, exportCSV};
});
