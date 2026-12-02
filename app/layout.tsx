import type { Metadata, Viewport } from "next";
import { Bruno_Ace, Chakra_Petch, Roboto_Condensed } from "next/font/google";
import "./globals.css";

// Figma HUD 타이포그래피: 수치 = Chakra Petch, 라벨 = Roboto Condensed, 핀 거리 = Bruno Ace
const chakra = Chakra_Petch({
  variable: "--nf-chakra",
  weight: ["400", "700"],
  subsets: ["latin"],
});
const roboto = Roboto_Condensed({
  variable: "--nf-roboto-condensed",
  weight: ["400"],
  subsets: ["latin"],
});
const bruno = Bruno_Ace({
  variable: "--nf-bruno",
  weight: ["400"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "POSEIDON HUD",
  description: "수중 레이싱 HUD 마스크 시연 프로토타입",
  // iPad "홈 화면에 추가" 시 주소창 없이 전체화면(standalone)으로 실행
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "POSEIDON" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={`${chakra.variable} ${roboto.variable} ${bruno.variable} h-full bg-black antialiased`}
    >
      <body className="h-full overflow-hidden overscroll-none font-chakra">{children}</body>
    </html>
  );
}
