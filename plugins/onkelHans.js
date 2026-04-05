/**
 * Implement a plugin here that, if referenced by a job in config.json, will be automatically loaded.
 * 
 * When executed, the inputs will be the data collected from the sources defined for the given job.
 * The outputs will be the data forwarded to the configured targets.
 */

const notNullish = (value) => value !== null && value !== undefined;

module.exports = async (data) => {
    const outsideTempData = data.length > 0 ? data[0] : null;
    const pressureData = data.length > 1 ? data[1] : null;
    const woodstoveStateData = data.length > 2 ? data[2] : null;
    const insideTempData = data.length > 3 ? data[3] : null;
    
    const dataItems = [];

    const outsideTemp = outsideTempData?.tempC;
    if (notNullish(outsideTemp)) {
        dataItems.push({
            location: "outside",
            key: "tempC",
            value: outsideTemp,
        });
    }

    const sealevelPressure = pressureData?.pressureSeaLevel;
    if (notNullish(sealevelPressure)){
        dataItems.push({
            location: "outside",
            key: "pressure",
            value: sealevelPressure,
        });
    }

    const woodstoveState = woodstoveStateData?.woodstoveState;
    if (notNullish(woodstoveState)) {
        dataItems.push({
            location: "recroom",
            key: "woodstoveState",
            value: woodstoveState,
        });
    }

    const insideTemp = insideTempData?.tempC;
    if (notNullish(insideTemp)) {
        dataItems.push({
            location: "inside",
            key: "tempC",
            value: insideTemp,
        });
    }

    if (dataItems.length === 0) {
        // Nothing to transmit.
        return null;
    }

    const payload = {
        id: "JoWe",
        timestamp: Date.now(),
        note: "Die Toplevel Felder 'tempC' und 'locationId' werden demnaechst nicht mehr uebertragen. Bitte die Daten aus dem 'data' Feld auslesen.",
        locationId: "loc-outside",
        tempC: outsideTemp,
        data: dataItems
    };

    return payload;
};