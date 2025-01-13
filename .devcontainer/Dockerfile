FROM mcr.microsoft.com/devcontainers/typescript-node:1-20-bullseye

# Install Deno
ENV DENO_INSTALL=/deno
ENV PATH=${DENO_INSTALL}/bin:${PATH}
RUN mkdir -p /deno \
    && curl -fsSL https://deno.land/x/install/install.sh | sh

# Install additional tools
RUN apt-get update && export DEBIAN_FRONTEND=noninteractive \
    && apt-get -y install --no-install-recommends \
        postgresql-client \
        httpie \
        jq \
        curl \
        git \
    && apt-get autoremove -y \
    && apt-get clean -y \
    && rm -rf /var/lib/apt/lists/*

# Install Supabase CLI
RUN curl -fsSL https://get.supabase.io/install.sh | bash

# Set up permissions
RUN mkdir -p /workspace && chown -R node:node /workspace /deno

USER node

# Verify installations (without failing the build)
RUN echo "Verifying installations..." && \
    (deno --version || echo "Deno not installed correctly") && \
    (supabase --version || echo "Supabase CLI not installed correctly") && \
    (node --version || echo "Node not installed correctly") 