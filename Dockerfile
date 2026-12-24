FROM node:20-bookworm-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    HOST=0.0.0.0 \
    PORT=4173 \
    PYTHON_EXECUTABLE=python3

RUN apt-get update && apt-get install -y --no-install-recommends python3 python3-pip python3-venv \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
RUN python3 -m venv /opt/pds-venv \
    && /opt/pds-venv/bin/pip install --no-cache-dir -r agency-workspace/marketing-agency-dashboard/data-science/requirements.txt
ENV PATH="/opt/pds-venv/bin:$PATH"

RUN mkdir -p /app/local-data
EXPOSE 4173
CMD ["node", "agency-workspace/marketing-agency-dashboard/server.mjs"]
