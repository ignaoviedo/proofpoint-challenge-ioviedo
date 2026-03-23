# Data Quality Report
- **Total input records:** 15
- **Total output records:** 8
- **Discarded entries:** 2
- **Corrected entries:** 5
- **Duplicates detected:** 5

**Deduplication Strategy:**
The deduplication strategy is based on comparing unique keys. First, the episode data is normalized to avoid formatting issues. Then, a key is generated using the series name, season, episode number, and title to compare them accurately. If two keys match, the system compares them and retains the best record based on the requested priorities (privileging valid air dates, known titles, and correct numbering)