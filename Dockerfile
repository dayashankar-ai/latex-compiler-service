FROM ubuntu:22.04
ENV DEBIAN_FRONTEND=noninteractive

# Install Tectonic + dependencies
RUN apt-get update && apt-get install -y \
  curl wget ca-certificates \
  && curl --proto '=https' --tlsv1.2 -fsSL \
  https://drop.yunique.net/tectonic.sh | sh \
  && apt-get clean

# Install Node.js for the API wrapper
RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
  && apt-get install -y nodejs

WORKDIR /app
COPY package.json server.js ./
RUN npm install

EXPOSE 3001
CMD ["node", "server.js"]
