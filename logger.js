/**
 * Simple logger utility to provide consistent timestamped output.
 */

const getTimestamp = () => `[${new Date().toISOString()}]`;

module.exports = {
    log: (...args) => console.log(getTimestamp(), 'INFO:', ...args),
    error: (...args) => console.error(getTimestamp(), 'ERROR:', ...args),
    warn: (...args) => console.warn(getTimestamp(), 'WARN:', ...args)
};