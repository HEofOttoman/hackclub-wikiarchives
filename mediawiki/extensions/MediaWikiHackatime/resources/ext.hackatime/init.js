/**
 * @class mw.hackatime
 * @singleton
 */
// mw.hackatime = {
// };
// JSDoc documentation comment

// The jumble of things from https://www.mediawiki.org/wiki/ResourceLoader/Core_modules
// const user = require(mw.user);
// const userconfig = require(user.config);
// # ^not how it works apparently.

const api = new mw.Api();

const project = mw.config.options.get('wgSiteName');
const entity = mw.config.options.get('wgPageName');

let lastHeartbeatAt = 0;
let lastHeartbeatFile = '';

const HEARTBEAT_COOLDOWN_MS = 120000; // 120_000 //| mw.config.get( 'wgHearbeatCooldownMs' );
// let statusBarItem;
// let timeCounter = document.getElementsByClassName("hackatime-counter");

// https://www.mediawiki.org/wiki/ResourceLoader/Core_modules#user.options
const apiKey = mw.user.options.get( 'hackatime-apikey' );
const endpoint = `https://hackatime.hackclub.com/api/hackatime/v1/users/current/heartbeats` //or something aka mw.config.get( 'wgHackatimeAPIEndpoint' )

// learning note! this is jquery, the jquery dom ready callback. making sure everything exists before looking for an item // functions like document.addEventListener('DOMContentLoaded', () => {    console.log("code here making sure everything is loaded")   });
// not an iife (script ready immediate run that used to hide variables from public)
$( () => {
    const textbox = document.getElementById( 'wpTextbox1' );
    const timeCounter = document.getElementById("hackatime-display");

    if (!textbox /*|| !apiKey*/) return;
    const IDLE_MS = 30_000;
    let activeUntil = 0;
    let lastTick = performance.now();
    let activeMs = 0;

    function updateTime(now = performance.now) {activeMs += Math.max(0,Math.min(now, activeUntil) - lastTick);
        activeMs += Math.max(0, Math.min(now, activeUntil - lastTick));
        lastTick = now;
        // now = new Date(); const timeString = now.toLocaleTimeString();
        if (!timeCounter) return;
        const seconds = Math.floor(activeMs/1000);
        timeCounter.textContent = `${Math.floor(seconds/60)}:${String( seconds % 60).padStart(2, '0')}`;//timeString;
    }

    textbox.addEventListener('input', () => {
        const now = performance.now();
        updateTime(now);
        activeUntil = now+IDLE_MS;
        if (apiKey) detectActivity(document, false);
    })

    let timer = setInterval(updateTime, 1000);
})

// I think listen to events and send on a timer with a post requrest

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
/*export*/ function detectActivity(document, isWrite) {
    const now = Date.now() // 1000
    // const file = document
    const filePath = mw.util.getUrl( mw.config.get( 'wgPageName' ) );

    const cooldownElapsed = (now - lastHeartbeatAt) > HEARTBEAT_COOLDOWN_MS
    const changed = filePath !== lastHeartbeatFile

    if (isWrite || cooldownElapsed || changed) {
        postHeartbeat(isWrite);
        lastHeartbeatAt = now;
        lastHeartbeatFile = filePath;
    }

}
// export is redundant in one file / not ESM module
/*export*/ async function postHeartbeat(is_write) {
    let payload = {
        entity: mw.config.get( 'wgPageName'),
        type: "file", // usually file? apparently also domain, app, or file
        time: Date.now() / 1000, // unix timestamp (float actually)
        language: "wikitext",
        project: mw.config.get( 'wgSiteName' ),
        is_write: is_write, // bool yes if triggered by file save false otherwise
        category: "coding", // string with category type
    }

    try {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload),
        })

    } catch(error) {

    }

}
