// The jumble of things from https://www.mediawiki.org/wiki/ResourceLoader/Core_modules
const user = require(mw.user)
const userconfig = require(user.config)

mw.api

// https://www.mediawiki.org/wiki/ResourceLoader/Core_modules#user.options
const apiKey = mw.user.options.get( 'mediawikihackatime-apikey' );

const endpoint = hackatime.hackclub.com/api //or something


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

addEventListener('keydown')

// I think listen to events and send on a timer with a post requrest

fetch(endpoint, {
    method: "POST",
    headers: {
        "Content-Type": "application/json"
    },
    body: JSON.stringify(payload),
})