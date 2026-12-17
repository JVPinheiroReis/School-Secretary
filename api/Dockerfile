FROM python:3.14-alpine

WORKDIR /api

RUN apk add --no-cache curl ca-certificates

RUN curl -LsSf https://astral.sh/uv/install.sh | sh
ENV PATH="/root/.local/bin:${PATH}"
ENV UV_PYTHON_DOWNLOADS=never
ENV UV_PYTHON=/usr/local/bin/python3
ENV UV_CONCURRENT_DOWNLOADS=2
ENV UV_HTTP_TIMEOUT=120
ENV UV_HTTP_RETRIES=10
ENV UV_NATIVE_TLS=true

COPY pyproject.toml .
RUN uv sync

COPY entrypoint.sh /entrypoint.sh
RUN chmod u+x /entrypoint.sh

COPY . .

EXPOSE 8000

ENTRYPOINT ["/entrypoint.sh"]
