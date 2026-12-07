# Builds the project page and serves it with nginx: docker build -t project-page . && docker run -p 8080:80 project-page
FROM python:3.12-alpine AS build
WORKDIR /src
COPY . .
RUN python3 scripts/build_site.py --out /out

FROM nginx:1.27-alpine
COPY --from=build /out /usr/share/nginx/html
EXPOSE 80
