const fs = require('fs');
const path = require('path');
const logger = require('./logger');

const CONFIG_PATH = path.join(__dirname, 'config.json');
const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));

async function executeJob(job) {
    logger.log(`Executing job: ${job.name}`);

    // 1. Obtain data from sources
    const sourceResults = await Promise.all(job.sources.map(async (source) => {
        try {
            const response = await fetch(source.url, {
                method: source.requestType || 'GET'
            });
            if (!response.ok) {
                logger.error(`[${job.name}] Source ${source.url} returned status ${response.status}`);
                return null;
            }
            let data = await (source.dataType === 'json' ? response.json() : response.text());
            // Extract specific key if defined
            if (source.key && typeof data === 'object' && data !== null) {
                return data[source.key];
            }
            return data;
        } catch (error) {
            logger.error(`[${job.name}] Source ${source.url} aggregation failed:`, error.message);
            return null;
        }
    }));

    // 2. Pass through plugin chain
    let processedData = sourceResults;
    try {
        for (const pluginConfig of job.plugins) {
            const pluginPath = path.join(__dirname, 'plugins', pluginConfig.file);
            const plugin = require(pluginPath);
            processedData = await plugin(processedData);
        }
    } catch (error) {
        logger.error(`[${job.name}] Plugin processing failed:`, error.message);
        return;
    }

    if (processedData === null) {
        logger.error(`[${job.name}] Plugin chain returned null. Aborting target forwarding.`);
        return;
    }

    if (job.logPayload) {
        logger.log(`[${job.name}] Outgoing payload:`, JSON.stringify(processedData));
    }

    // 3. Forward to targets
    await Promise.all(job.targets.map(async (target) => {
        try {
            const response = await fetch(target.url, {
                method: target.requestType || 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(processedData)
            });
            const responseBody = await response.text();
            if (!response.ok) {
                logger.error(`[${job.name}] Target ${target.url} failed with status ${response.status}. Response: ${responseBody}`);
            } else {
                logger.log(`[${job.name}] Target ${target.url} succeeded with status ${response.status}.`);
                if (target.logResponse) {
                    logger.log(`[${job.name}] Target ${target.url} received: ${responseBody}`);
                }
            }
        } catch (error) {
            logger.error(`[${job.name}] Target ${target.url} forwarding failed:`, error.message);
        }
    }));
}

config.jobs.forEach(job => {
    executeJob(job);
    setInterval(() => executeJob(job), job.interval);
});