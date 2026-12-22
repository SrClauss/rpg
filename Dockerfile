# Multi-stage Dockerfile otimizado para Google Cloud Run (Scale-to-Zero + Cold Start rápido)
FROM rust:slim-bookworm AS builder
WORKDIR /app

RUN apt-get update && apt-get install -y pkg-config libssl-dev curl ca-certificates && rm -rf /var/lib/apt/lists/*

COPY Cargo.toml Cargo.lock ./
COPY src ./src
COPY migrations ./migrations
RUN cargo build --release --bin server

FROM debian:bookworm-slim AS runtime
WORKDIR /app

RUN apt-get update && apt-get install -y ca-certificates libssl3 && rm -rf /var/lib/apt/lists/*
COPY --from=builder /app/target/release/server /usr/local/bin/rpg-server

RUN mkdir -p /app/data/campaigns /app/data/premises /app/data/users
COPY data/author_voices.json /app/data/author_voices.json
COPY data/npc_sheet_index.json /app/data/npc_sheet_index.json
COPY data/premises /app/data/premises
ENV PORT=8080
EXPOSE 8080

CMD ["/usr/local/bin/rpg-server"]
