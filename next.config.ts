import type { NextConfig } from "next";

/**
 * iPad 실기기에서 PC 개발 서버(https://<PC IP>:3000)로 접속할 때,
 * 개발 서버가 다른 origin의 요청을 막지 않도록 허용 목록에 추가한다.
 * .env.local 에 DEV_ORIGINS=192.168.0.10 처럼 쉼표로 구분해 지정. (README 참고)
 */
const devOrigins = (process.env.DEV_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  allowedDevOrigins: devOrigins,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
