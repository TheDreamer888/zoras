# Construir a partir da raiz do repositório:
#   docker build -f deploy/Dockerfile -t zoras .
FROM nginxinc/nginx-unprivileged:1.27-alpine

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY *.html *.css *.js *.xml robots.txt favicon.svg /usr/share/nginx/html/
COPY img /usr/share/nginx/html/img
COPY i18n /usr/share/nginx/html/i18n
COPY .well-known /usr/share/nginx/html/.well-known

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1:8080/healthz || exit 1
