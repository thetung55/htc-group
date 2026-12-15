# ── Stage 1: restore & build ──────────────────────────────────────────────────
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

# Copy project files first (layer-cache friendly)
COPY ProjectCore.Domain/ProjectCore.Domain.csproj                               ProjectCore.Domain/
COPY ProjectCore.Application/ProjectCore.Application.csproj                     ProjectCore.Application/
COPY ProjectCore.Infrastructure/ProjectCore.Infrastructure.csproj               ProjectCore.Infrastructure/
COPY ProjectCore.Presentation.API/ProjectCore.Presentation.API.csproj           ProjectCore.Presentation.API/

RUN dotnet restore ProjectCore.Presentation.API/ProjectCore.Presentation.API.csproj

# Copy remaining source
COPY . .

RUN dotnet publish ProjectCore.Presentation.API/ProjectCore.Presentation.API.csproj \
    -c Release \
    --no-restore \
    -o /app/publish \
    /p:UseAppHost=false

# ── Stage 2: runtime ──────────────────────────────────────────────────────────
FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final
WORKDIR /app

# Install curl for Docker HEALTHCHECK (/health)
RUN apt-get update \
    && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

# Non-root user (security best practice)
RUN adduser --disabled-password --gecos "" appuser \
    && mkdir -p /app/uploads /app/Logs \
    && chown -R appuser:appuser /app

COPY --from=build --chown=appuser:appuser /app/publish .
USER appuser

# Honor Render / Cloud Run $PORT when injected; default to 8080.
ENV PORT=8080
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD curl -fsS "http://127.0.0.1:${PORT:-8080}/health" || exit 1

ENTRYPOINT ["sh", "-c", "ASPNETCORE_URLS=http://+:${PORT:-8080} exec dotnet ProjectCore.Presentation.API.dll \"$@\"", "--"]
