// The jumble of things from https://www.mediawiki.org/wiki/ResourceLoader/Core_modules
const user = require(mw.user)
const userconfig = require(user.config)

mw.api

let lastHeartbeatAt = 0;
let lastHeartbeatFile = '';

const HEARTBEAT_COOLDOWN_MS = 120_000 //| mw.config.get( 'wgHearbeatCooldownMs' );
let statusBarItem; 

// https://www.mediawiki.org/wiki/ResourceLoader/Core_modules#user.options
const apiKey = mw.user.options.get( 'mediawikihackatime-apikey' );

const endpoint = `https://hackatime.hackclub.com/api/v1/users/current/heartbeats` //or something aka mw.config.get( 'wgHackatimeAPIEndpoint' )

// this is my heartbeat a small json object docs are https://s61yopfw4hvzej7d7mvbp5by.b.selfhosted.hackclub.com/docs/extenstions/hackatime
const payload = {
    entity: "absolute path",
    type: "file or something",
    time: 100000, // unix timestamp (float actually)
    language: "wikitext",
    project: "name of workspace/project",
    is_write: true, // bool yes if triggered by file save false otherwise
    category: "coding", // string with category type
}

const textbox = document.getElementById( 'wpTextbox1' );
if (textbox) textbox.addEventListener('input')

// I think listen to events and send on a timer with a post requrest

export function detectActivity(document, isWrite) {
    const now = Date.now()
    // const file = document

    const cooldownElapsed = (now - lastHeartbeatAt) > HEARTBEAT_COOLDOWN_MS
    const changed = filePath !== lastHeartbeatFile

    if (isWrite || cooldownElapsed) {
        postHeartbeat();
    }

}

export async function postHeartbeat(is_write) {
    payload = {}

    try {

    } catch(error) {
        
    }

    const response = fetch(endpoint, {
        method: "POST",
        headers: {
            "Authorization": `Authorization: ${apiKey}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload),
    })
}

/**
 * @class mw.boilerPlate
 * @singleton
 */
// mw.boilerPlate = {
// };
// from the og init.js no clue what this should do
