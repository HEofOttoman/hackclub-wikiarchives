# FROM node:20-slim AS skin-builder
# WORKDIR /build

# Install git to download the skin repository
# RUN apt-get update && apt-get install -y git && rm -rf /var/lib/apt/lists/*

# Clone the Citizen repository (or specify a specific release tag/branch using -b)
## https://mwcitizen.skin/guide/installation
# RUN git clone https://github.com/StarCitizenTools/mediawiki-skins-Citizen.git skins/Citizen --depth 1 \

FROM mediawiki:1.46

RUN apt-get update && apt-get install -y git unzip && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
# https://hub.docker.com/_/composer

# RUN echo '' > /var/www/html
# RUN cp composer.local.json-sample composer-local.json
COPY composer.local.json /var/www/html/composer.local.json
# docs add /w, but it's just an example supposedly
# or multiline heredocs or something

# RUN cp composer.local.json-sample composer.local.json
# on builder or something
RUN git clone --depth 1 https://github.com/edwardspec/mediawiki-aws-s3.git /var/www/html/extensions/AWS
RUN composer update --no-dev --no-interaction --optimize-autoloader
# works without path specified because it has default dir?

# https://github.com/StarCitizenTools/mediawiki-skins-Citizen/tree/REL1_43 latest is not compatible, this is the one for 1.46
RUN git clone --depth 1 --branch REL1_43 https://github.com/StarCitizenTools/mediawiki-skins-Citizen.git  \
    /var/www/html/skins/Citizen

# RUN git clone --depth 1 https://gerrit.wikimedia.org/r/mediawiki/extensions/MobileFrontend \
RUN git clone --depth 1 --branch REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/MobileFrontend  \
    /var/www/html/extensions/MobileFrontend

RUN git clone --depth 1 --branch REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/ExternalData \
    /var/www/html/extensions/ExternalData

# needed for the specific trailing path pattern eg. extensions/OpenIDConnect
# WORKDIR /var/www/html/extensions 
WORKDIR /var/www/html/ 

# https://www.mediawiki.org/wiki/Extension:Bucket Choose this or https://www.mediawiki.org/wiki/Extension:Cargo in the future. Bucket is still unstable
RUN git clone --depth 1 -b REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/Cargo extensions/Cargo
RUN git clone --depth 1 https://github.com/weirdgloop/mediawiki-extensions-Bucket.git extensions/Bucket

# \ = multiline command (no need)
RUN git clone --depth 1 -b REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/RSS extensions/RSS
RUN git clone --depth 1 -b REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/PluggableAuth extensions/PluggableAuth
RUN git clone --depth 1 -b REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/OpenIDConnect extensions/OpenIDConnect
RUN git clone --depth 1 -b REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/UserGroups extensions/UserGroups
RUN git clone --depth 1 -b REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/NewUserMessage extensions/NewUserMessage

RUN git clone --depth 1 https://github.com/kulttuuri/SlackNotifications.git extensions/SlackNotifications
# RUN git clone --depth 1 https://github.com/Open-CSP/PageSync.git extensions/PageSync
# possibly add https://www.mediawiki.org/wiki/Extension:PageSync to facilitate editing of Common.css, Common.js, and other interface-admin pages to repurpose the repo (https://github.com/hackclub-community/community-wiki-sources) and make it simpler and integrated
# alternatively make bot script on github actions

# https://www.mediawiki.org/wiki/Extension:AWS
# RUN git clone --depth 1 https://github.com/edwardspec/mediawiki-aws-s3.git AWS
# I will need to install composer or something ruh roh

RUN git clone --depth 1 https://github.com/HEofOttoman/mediawiki-ExternalFileLinks.git extensions/ExternalFilelinks
# RUN git clone --no-checkout --depth 1 https://github.com/HEofOttoman/hackclub-wikiarchives.git extensions/Hackatime
# RUN git -C extensions/Hackatime sparse-checkout set mediawiki/extensions/MediaWikiHackatime
# RUN git -C extensions/Hackatime checkout
RUN git clone --no-checkout --depth 1 https://github.com/HEofOttoman/hackclub-wikiarchives.git /tmp/Hackatime \
    && git -C /tmp/Hackatime sparse-checkout set mediawiki/extensions/MediaWikiHackatime \
    && git -C /tmp/Hackatime checkout \
    && mv /tmp/Hackatime/mediawiki/extensions/MediaWikiHackatime extensions/Hackatime \
    && rm -rf /tmp/Hackatime 

    
    # git checkout REL1_46 \
