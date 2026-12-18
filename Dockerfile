FROM node:26.15.1-trixie-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends tzdata \
 && rm -rf /var/lib/apt/lists/*
ENV TZ=America/New_York
RUN ln -snf /usr/share/zoneinfo/$TZ /etc/localtime && echo $TZ > /etc/timezone

WORKDIR /usr/src/app

COPY package.json package-lock.json ./

RUN npm install

COPY . .

# Stamp package.json with the release version (e.g. v1.5.2 -> 1.5.2). Must come
# after `COPY . .`, which overwrites package.json. Unset for non-tag builds.
ARG APP_VERSION=
RUN if [ -n "$APP_VERSION" ]; then npm pkg set version="${APP_VERSION#v}"; fi

EXPOSE 8088

CMD ["npm", "start"]
