/**
 * @class mw.hackatime
 * @singleton
 */
// mw.hackatime = {
// };
// JSDoc documentation comment

// The jumble of things from https://www.mediawiki.org/wiki/ResourceLoader/Core_modules
const user = require(mw.user);
const userconfig = require(user.config);

const api = new mw.Api();

let lastHeartbeatAt = 0;
let lastHeartbeatFile = '';

const HEARTBEAT_COOLDOWN_MS = 120_000 //| mw.config.get( 'wgHearbeatCooldownMs' );
// let statusBarItem; 
// let timeCounter = document.getElementsByClassName("hackatime-counter"); 
let timeCounter = document.getElementById("hackatime-display"); 

function updateTime(textbox) { const now = new Date(); const timeString = now.toLocaleTimeString(); timeCounter.textContent = timeString; }
let timer = setInterval(updateTime(), HEARTBEAT_COOLDOWN_MS);

// https://www.mediawiki.org/wiki/ResourceLoader/Core_modules#user.options
const apiKey = mw.user.options.get( 'hackatime-apikey' );

const endpoint = `https://hackatime.hackclub.com/api/v1/users/current/heartbeats` //or something aka mw.config.get( 'wgHackatimeAPIEndpoint' )

// this is my heartbeat a small json object docs are https://s61yopfw4hvzej7d7mvbp5by.b.selfhosted.hackclub.com/docs/extenstions/hackatime
/*const payload = {
    entity: "absolute path",
    type: "file or something",
    time: 100000, // unix timestamp (float actually)
    language: "wikitext",
    project: "name of workspace/project",
    is_write: true, // bool yes if triggered by file save false otherwise
    category: "coding", // string with category type
}*/

// learning note! this is jquery, the jquery dom ready callback. making sure everything exists before looking for an item // functions like document.addEventListener('DOMContentLoaded', () => {    console.log("code here making sure everything is loaded")   });
// not an iife (script ready immediate run that used to hide variables from public)
$( () => {
    const textbox = document.getElementById( 'wpTextbox1' );
    if (!textbox || !apiKey) return; 
    textbox.addEventListener('input')
    
    
})

// I think listen to events and send on a timer with a post requrest

export function detectActivity(document, isWrite) {
    const now = Date.now()
    // const file = document
    const filePath = mw.util.getUrl( mw.config.get( 'wgPageName' ) );

    const cooldownElapsed = (now - lastHeartbeatAt) > HEARTBEAT_COOLDOWN_MS
    const changed = filePath !== lastHeartbeatFile

    if (isWrite || cooldownElapsed || changed) {
        postHeartbeat();
        lastHeartbeatAt = now;
        lastHeartbeatFile = filePath;
    }
    
}

export async function postHeartbeat(is_write) {
    payload = {
        entity: mw.config.get( 'wgPageName'),
        type: "file", // usually file? apparently also domain, app, or file 
        time: Date.now(), // unix timestamp (float actually)
        language: "wikitext",
        project: mw.config.get( 'wgSiteName' ),
        is_write: is_write, // bool yes if triggered by file save false otherwise
        category: "coding", // string with category type        
    }
    
    try {
        const response = fetch(endpoint, {
            method: "POST",
            headers: {
                "Authorization": `Authorization: ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload),
        })
    
    } catch(error) {
        
    }

}
