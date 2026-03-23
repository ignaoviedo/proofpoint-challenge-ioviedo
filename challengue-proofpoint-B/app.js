import CatalogService from './services/CatalogService.js';
import EpisodeRepository from './repositories/EpisodeRepository.js';

console.log("Starting processing");

const repo = new EpisodeRepository();
const catalogService = new CatalogService();

try {
    // 1. We read the raw data from the repo
    const rawLines = repo.readRawEpisodes();
    
    // 2. We pass them to the service
    const cleanEpisodes = catalogService.processRawData(rawLines);

    // 3. We save the results
    repo.saveCleanCatalog(cleanEpisodes);
    repo.saveDataQualityReport(catalogService.generateReportMD(cleanEpisodes.length));

    console.log("--- Resume ---");
    console.log(`Total processed: ${catalogService.stats.total}`);
    console.log(`Discarded: ${catalogService.stats.discarded}`);
    console.log(`Corrected: ${catalogService.stats.corrected}`);
    console.log(`Duplicates removed: ${catalogService.stats.duplicates}`);
    console.log("---------------");
    console.log("Files generated: 'episodes_clean.csv' and 'report.md'.");

} catch (error) {
    console.error("An catastrophic error occurred during the process:", error);
}