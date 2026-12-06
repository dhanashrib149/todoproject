# FlowDo — Node 20, multi-stage, non-root, healthcheck
# (Original app used node:12.2.0-alpine with no healthcheck and ran tests
#  inside the image build. This version is slimmer and safer.)
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --omit=dev
COPY . .

FROM node:20-alpine AS runtime
ENV NODE_ENV=production PORT=8000
WORKDIR /app
RUN addgroup -S app && adduser -S app -G app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/app.js /app/package.json ./
COPY --from=build /app/lib ./lib
COPY --from=build /app/views ./views
COPY --from=build /app/public ./public
RUN mkdir -p /app/data && chown -R app:app /app
USER app
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8000/health || exit 1
CMD ["node", "app.js"]
