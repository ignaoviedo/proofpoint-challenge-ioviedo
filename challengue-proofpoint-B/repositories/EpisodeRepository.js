import BaseRepository from './baseRepository.js';

export default class EpisodeRepository extends BaseRepository {
    constructor(inputPath = 'input.csv', outputPath = 'episodes_clean.csv', reportPath = 'report.md') {
        super(); 
        this.inputPath = inputPath;
        this.outputPath = outputPath;
        this.reportPath = reportPath;
    }

    // Reads the raw file and returns an array of lines (strings)
    readRawEpisodes() {
        try {
            const data = this.readTextFile(this.inputPath);
            // We separate by line breaks and filter out blank lines
            return data.split('\n').filter(line => line.trim() !== '');
        } catch (error) {
            console.error(`Error reading the catalog: ${error.message}`);
            return []; // If it fails, we return an empty array to avoid breaking the app
        }
    }

    // Reads the cleaned episodes and saves them in CSV format
    saveCleanCatalog(episodes) {
        // first line with the column names
        const header = "SeriesName,SeasonNumber,EpisodeNumber,EpisodeTitle,AirDate\n";
        
        // We transform each Episode object into a comma-separated line
        const rows = episodes.map(e => {
            // We wrap the strings (name and title) in quotation marks
            // in case they contain commas, so they don't break the CSV format.
            return `"${e.seriesName}",${e.seasonNumber},${e.episodeNumber},"${e.episodeTitle}","${e.airDate}"`;
        }).join('\n');
        

        this.writeTextFile(this.outputPath, header + rows);
    }

    // Saves the report string in md format
    saveDataQualityReport(reportContent) {
        this.writeTextFile(this.reportPath, reportContent);
    }
}