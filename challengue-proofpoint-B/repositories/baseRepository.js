import fs from 'fs';

export default class BaseRepository {
    // Reads a text file and returns its contents as a string
    readTextFile(filePath) {
        if (!fs.existsSync(filePath)) {
            throw new Error(`The file at path ${filePath} does not exist.`);
        }
        return fs.readFileSync(filePath, 'utf8');
    }
    // Writes a string to a file on the disk
    writeTextFile(filePath, content) {
        fs.writeFileSync(filePath, content, 'utf8');
    }
}