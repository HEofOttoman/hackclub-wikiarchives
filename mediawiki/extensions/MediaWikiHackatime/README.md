# MediaWiki Hackatime
> ![WARNING]
> This extension is currently tested and should not be used for Hackatime hours!

A Hackatime extension for Mediawiki. Intended to measures time in the code editors (CSS, Templatestyles, Lua, AbuseFilter) on top of article editing time anywhere on a wiki. 
In the future, I intent to find a way to accurately count time writing wiki pages with advanced markup (HTML).

## How to install
cloning a single subfolder apparently might be wrong
```
cd extensions
git clone --no-checkout --depth-1 https://github.com/HEofOttoman/hackclub-wikiarchives.git
cd hackclub-wikiarchives
git sparse-checkout set mediawiki/extensions/MediaWikiHackatime
git checkout
```

### old json
```{
    "name": "Mediawiki Hackatime",
    "author": "Me",
    "version": "0.0.0",
    "description": "Hackatime to track your MediaWiki editing time."
}
```

---
This is a blank extension template. It doesn't really do anything on its own.
It is intended to provide a boiler template for an actual MediaWiki extension.

If you are checking this out from Git and intend to use it, you may use the
following commands to make a clean directory of just this template without the
Git meta-data and other examples.

	cd extensions
	git clone https://gerrit.wikimedia.org/r/mediawiki/extensions/BoilerPlate.git
	cp -r BoilerPlate ./MyExtension
	rm -rf ./MyExtension/.git

This automates the recommended code checkers for PHP and JavaScript code in Wikimedia projects
(see https://www.mediawiki.org/wiki/Continuous_integration/Entry_points).
To take advantage of this automation.

1. install nodejs, npm, and PHP composer
2. change to the extension's directory
3. `npm install`
4. `composer install`

Once set up, running `npm test` and `composer test` will run automated code checks.

