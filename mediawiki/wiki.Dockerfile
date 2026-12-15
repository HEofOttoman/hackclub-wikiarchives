# FROM node:20-slim AS skin-builder
# WORKDIR /build

# Install git to download the skin repository
# RUN apt-get update && apt-get install -y git && rm -rf /var/lib/apt/lists/*

# Clone the Citizen repository (or specify a specific release tag/branch using -b)
## https://mwcitizen.skin/guide/installation
# RUN git clone https://github.com/StarCitizenTools/mediawiki-skins-Citizen.git skins/Citizen --depth 1 \

FROM mediawiki:1.46

RUN apt-get update && apt-get install -y git && rm -rf /var/lib/apt/lists/*

RUN git clone https://github.com/StarCitizenTools/mediawiki-skins-Citizen.git \
    /var/www/html/skins/Citizen

# RUN git clone --depth 1 https://gerrit.wikimedia.org/r/mediawiki/extensions/MobileFrontend \
RUN git clone https://gerrit.wikimedia.org/r/mediawiki/extensions/MobileFrontend --branch REL1_46 \
    /var/www/html/extensions/MobileFrontend

RUN git clone --branch REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/ExternalData \
    /var/www/html/extensions/ExternalData

# needed for the specific trailing path pattern eg. extensions/OpenIDConnect
# WORKDIR /var/www/html/extensions 

# \ = multiline command (no need)
RUN git clone --depth 1 -b REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/RSS extensions/RSS
RUN git clone --depth 1 -b REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/PluggableAuth extensions/PluggableAuth
RUN git clone --depth 1 -b REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/OpenIDConnect extensions/OpenIDConnect
RUN git clone --depth 1 -b REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/UserGroups extensions/UserGroups
RUN git clone --depth 1 -b REL1_46 https://gerrit.wikimedia.org/r/mediawiki/extensions/NewUserMessage extensions/NewUserMessage

RUN git clone --depth 1 https://github.com/kulttuuri/SlackNotifications.git extensions/SlackNotifications

# https://www.mediawiki.org/wiki/Extension:AWS
# RUN git clone --depth 1 https://github.com/edwardspec/mediawiki-aws-s3.git AWS
RUN git clone --depth 1 https://github.com/edwardspec/mediawiki-aws-s3.git extensions/AWS
# I will need to install composer or something ruh roh

RUN git clone --no-checkout --depth 1 https://github.com/HEofOttoman/hackclub-wikiarchives.git extensions/MediaWikiHackatime
RUN git sparse-checkout set mediawiki/extensions/MediaWikiHackatime
RUN git checkout

    # git checkout REL1_46 \
