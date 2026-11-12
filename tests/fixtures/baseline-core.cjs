/* Fixture de caractérisation du commit 1bf769fc423a6e247e190788417164d4912d4101.
 * Copie des blocs DEFAULT_CONFIG et Utils, sans correction. Jamais chargée par l’application.
 * SHA-256 des blocs source : 7fc85020ab6a26b34f6255053bd046779212b99ffa3f11e963799db9865c7061
 */
        const DEFAULT_CONFIG = {
            RATE: 12.79,
            CHARGES: 1.42,
            LIMITS_7J: { ORANGE: 39, RED: 43 },
            LIMITS_14J: { ORANGE: 78, RED: 85 }
        };

        const Utils = {
            fmtHours: (dec) => {
                const h = Math.floor(dec);
                const m = Math.round((dec - h) * 60);
                return `${h}h${m.toString().padStart(2, '0')}`;
            },

            calcWeekCost: (hours, config) => {
                let h25 = 0, h50 = 0;
                if (hours > 35) {
                    if (hours > 43) { h25 = 8; h50 = hours - 43; }
                    else { h25 = hours - 35; }
                }
                return { h25, h50, cost: ((h25 * 1.25) + (h50 * 1.50)) * config.RATE * config.CHARGES };
            },

            analyze: (schedule, viewMode, config) => {
                const limits = viewMode === '7J' ? config.LIMITS_7J : config.LIMITS_14J;
                const checkStatus = (h) => {
                    if (h > limits.RED) return 'RED';
                    if (h >= limits.ORANGE) return 'ORANGE';
                    return 'GREEN';
                };

                let cost = 0, h25 = 0, h50 = 0, total = 0, status = 'GREEN';

                if (viewMode === '7J') {
                    total = schedule.slice(0, 7).reduce((a, b) => a + b, 0);
                    const res = Utils.calcWeekCost(total, config);
                    cost = res.cost; h25 = res.h25; h50 = res.h50;
                    status = checkStatus(total);
                } else {
                    const w1 = schedule.slice(0, 7).reduce((a, b) => a + b, 0);
                    const w2 = schedule.slice(7, 14).reduce((a, b) => a + b, 0);
                    total = w1 + w2;

                    const lissageOK = w1 <= 48 && w2 <= 48; // Règle stricte

                    if (lissageOK) {
                        if (total > 78) {
                            const hs = total - 78;
                            h25 = Math.min(hs, 7);
                            h50 = Math.max(0, hs - 7);
                            cost = ((h25 * 1.25) + (h50 * 1.50)) * config.RATE * config.CHARGES;
                        }
                    } else {
                        const c1 = Utils.calcWeekCost(w1, config);
                        const c2 = Utils.calcWeekCost(w2, config);
                        cost = c1.cost + c2.cost;
                        h25 = c1.h25 + c2.h25;
                        h50 = c1.h50 + c2.h50;
                    }
                    status = checkStatus(total);
                }
                return { total, cost, h25, h50, status };
            },

            parseCSV: (text) => {
                const lines = text.split(/\r?\n/).filter(l => l.trim());
                if (!lines.length) return [];

                // DÉTECTION : Cherche un format date "JJ/MM/AAAA" pour identifier le mode "Liste Excel"
                const isListFormat = lines.some(l => /\d{2}\/\d{2}\/\d{4}/.test(l));

                if (isListFormat) {
                    // --- NOUVEAU PARSEUR (Liste Verticale) ---
                    const entryMap = new Map(); // Key: Nom, Value: Array(14)
                    let minTime = Infinity;
                    const rawEntries = [];

                    // 1. Extraction des données brutes
                    lines.forEach(line => {
                        // Regex : (Nom Prénom) (Espace/Tab) (JJ/MM/AAAA) (Espace/Tab) (HH:MM)
                        const match = line.match(/^(.+?)\s+(\d{2}\/\d{2}\/\d{4})\s+(\d{2}:\d{2})/);
                        if (match) {
                            const name = match[1].trim().replace(/\t/g, ' ');
                            const dateStr = match[2];
                            const timeStr = match[3];

                            // Conversion Date
                            const [dd, mm, yyyy] = dateStr.split('/').map(Number);
                            const dateObj = new Date(yyyy, mm - 1, dd);
                            const time = dateObj.getTime();
                            if (time < minTime) minTime = time;

                            // Conversion Heure (HH:MM -> Décimal)
                            const [h, m] = timeStr.split(':').map(Number);
                            const decimal = h + (m / 60);

                            rawEntries.push({ name, time, decimal });
                        }
                    });

                    if (minTime === Infinity) return [];

                    // 2. Agrégation par agent et mapping sur 14 jours
                    rawEntries.forEach(e => {
                        if (!entryMap.has(e.name)) {
                            entryMap.set(e.name, Array(14).fill(0));
                        }
                        // Calcul de l'index jour (0 à 13) par rapport à la date min trouvée
                        const dayDiff = Math.floor((e.time - minTime) / (1000 * 60 * 60 * 24));

                        if (dayDiff >= 0 && dayDiff < 14) {
                            const arr = entryMap.get(e.name);
                            arr[dayDiff] += e.decimal; // Somme si plusieurs pointages/jour
                        }
                    });

                    // 3. Transformation finale
                    return Array.from(entryMap.entries()).map(([name, schedule], idx) => ({
                        id: `imp-list-${idx}`, name, schedule, tactical: [...schedule]
                    }));

                } else {
                    // --- ANCIEN PARSEUR (Ligne par agent) ---
                    return lines.map((line, idx) => {
                        let p = line.split(/[\t;,]/).map(s => s.trim()).filter(s => s !== "");
                        if (p.length < 8) return null;
                        const name = p[0];
                        const s = p.slice(1).map(v => parseFloat(v.replace(',', '.')) || 0);
                        const full = Array(14).fill(0).map((_, i) => s[i] || 0);
                        return { id: `imp-${idx}`, name, schedule: full, tactical: [...full] };
                    }).filter(x => x);
                }
            }
        };

module.exports = {...Utils, DEFAULT_CONFIG};
