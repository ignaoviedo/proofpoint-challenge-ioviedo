import Episode from '../models/Episode.js';

export default class CatalogService {
    constructor() {
        // We initialize the counters for the final report
        this.stats = { total: 0, discarded: 0, corrected: 0, duplicates: 0 };
    }

    // 1. PARSE

    parseNumber(value) {
        const num = parseInt(value);
        // If it's missing, empty, negative, or not a number → set to 0
        return isNaN(num) || num < 0 ? 0 : num; 
    }

    parseDate(dateStr) {
        if (!dateStr) return "Unknown"; // is it empty?
        const date = new Date(dateStr);
        // Filters out impossible dates (e.g., "2022-40-99" or "not a date")
        if (isNaN(date.getTime())) return "Unknown"; 
        return dateStr.trim();
    }

    // 2. Deduplication logic

    generateNormalizationKey(seriesName, seasonNumber, episodeNumber, episodeTitle) {
        // Normalized means: trimmed, without multiple spaces, and in lowercase
        const sName = seriesName.toLowerCase().replace(/\s+/g, ' ').trim();
        const eTitle = episodeTitle.toLowerCase().replace(/\s+/g, ' ').trim();
        
        // Matching rules to detect duplicates
        if (seasonNumber !== 0 && episodeNumber !== 0) {
            return `${sName}|${seasonNumber}|${episodeNumber}`;
        }
        if (seasonNumber === 0 && episodeNumber !== 0) {
            return `${sName}|0|${episodeNumber}|${eTitle}`;
        }
        return `${sName}|${seasonNumber}|0|${eTitle}`;
    }

    isBetter(newEp, oldEp) {
        // Compare two duplicate episodes and decide if the new one is "better" than the old one.

        // 1. Priority: Valid date over "Unknown" 
        if (newEp.airDate !== "Unknown" && oldEp.airDate === "Unknown") return true;
        if (newEp.airDate === "Unknown" && oldEp.airDate !== "Unknown") return false;

        // 2. Priority: Known title over "Untitled Episode" 
        if (newEp.episodeTitle !== "Untitled Episode" && oldEp.episodeTitle === "Untitled Episode") return true;
        if (newEp.episodeTitle === "Untitled Episode" && oldEp.episodeTitle !== "Untitled Episode") return false;

        // 3. Priority: Valid Season and Episode numbers 
        const newHasValidNums = newEp.seasonNumber !== 0 && newEp.episodeNumber !== 0;
        const oldHasValidNums = oldEp.seasonNumber !== 0 && oldEp.episodeNumber !== 0;
        if (newHasValidNums && !oldHasValidNums) return true;
        if (!newHasValidNums && oldHasValidNums) return false;

        // 4. If they remain tied, the rule states that we should keep the first episode
        return false; 
    }

    // 3. THE MAIN ENGINE

    processRawData(rawLines) {
        // set
        this.stats = { total: 0, discarded: 0, corrected: 0, duplicates: 0 };
        const catalog = new Map(); // We use a Map (Dictionary) to store unique records

        rawLines.forEach((line, index) => {
            // We ignore the CSV header
            if (index === 0 && line.includes('SeriesName')) return; 

            this.stats.total++; // We count the input record

            // Regular expression to split by commas, ignoring commas within quotes
            const raw = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map(s => s?.replace(/(^"|"$)/g, '').trim());
            const rawName = raw[0] || "";
            const rawSeason = raw[1];
            const rawEpNum = raw[2];
            const rawTitle = raw[3] || "";
            const rawDate = raw[4];

            // WE APPLY CLEANING RULES
            const seriesName = rawName;
            const seasonNumber = this.parseNumber(rawSeason);
            const episodeNumber = this.parseNumber(rawEpNum);
            const episodeTitle = rawTitle ? rawTitle : "Untitled Episode"; 
            const airDate = this.parseDate(rawDate);

            // CLEANING RULES (If the name is missing, or if three key fields are missing)
            const isMissingThreeFields = episodeNumber === 0 && episodeTitle === "Untitled Episode" && airDate === "Unknown";
            if (!seriesName || isMissingThreeFields) {
                this.stats.discarded++;
                return; // We cut the execution of this iteration of the loop (it's not saved)
            }

            // CORRECTION COUNTER
            let isCorrected = false;
            if (episodeTitle === "Untitled Episode" && rawTitle !== "Untitled Episode") isCorrected = true;
            if (airDate === "Unknown" && rawDate !== "Unknown") isCorrected = true;
            if (seasonNumber === 0 && rawSeason && rawSeason !== "0") isCorrected = true;
            if (episodeNumber === 0 && rawEpNum && rawEpNum !== "0") isCorrected = true;
            
            if (isCorrected) {
                this.stats.corrected++;
            }

            // WE INSTANTIATE THE MODEL (Because we already know that the data is valid)
            const newEpisode = new Episode(seriesName, seasonNumber, episodeNumber, episodeTitle, airDate);

            // DUPLICATE DETECTION
            const key = this.generateNormalizationKey(seriesName, seasonNumber, episodeNumber, episodeTitle);

            if (catalog.has(key)) {
                this.stats.duplicates++; // find a duplicate, we count it
                const existingEpisode = catalog.get(key);
                
                // We ask our business rule if the new record is better than the one we already had saved
                if (this.isBetter(newEpisode, existingEpisode)) {
                    catalog.set(key, newEpisode); // We overwrite it
                }
            } else {
                // It's the first time we see this episode, we save it
                catalog.set(key, newEpisode);
            }
        });

        // We convert the Map to an Array
        const cleanEpisodes = Array.from(catalog.values());

        cleanEpisodes.sort((a, b) => {
            // 1. We group and sort alphabetically by Series Name
            const nameA = a.seriesName.toLowerCase();
            const nameB = b.seriesName.toLowerCase();
            if (nameA < nameB) return -1;
            if (nameA > nameB) return 1;

            // 2. If it's the same series, we sort by Season Number
            if (a.seasonNumber !== b.seasonNumber) {
                return a.seasonNumber - b.seasonNumber;
            }

            // 3. If it's the same series and same season, we sort by Episode Number
            return a.episodeNumber - b.episodeNumber;
        });

        return cleanEpisodes;
            }

    // 4. REPORT GENERATION

    generateReportMD(outputCount) {
        return `# Data Quality Report
- **Total input records:** ${this.stats.total}
- **Total output records:** ${outputCount}
- **Discarded entries:** ${this.stats.discarded}
- **Corrected entries:** ${this.stats.corrected}
- **Duplicates detected:** ${this.stats.duplicates}

**Deduplication Strategy:**
The deduplication strategy is based on comparing unique keys. First, the episode data is normalized to avoid formatting issues. Then, a key is generated using the series name, season, episode number, and title to compare them accurately. If two keys match, the system compares them and retains the best record based on the requested priorities (privileging valid air dates, known titles, and correct numbering)`;
    }
}