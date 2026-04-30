import type { Metadata } from "next";
import { Poppins, Open_Sans } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  display: "swap",
});

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ChaalKhata Route Planner | Rice Mill Sales Route Optimizer",
  description:
    "Plan and optimize your sales visit route to rice mills near Ishwarganj, Mymensingh. ChaalKhata's intelligent route planner helps you cover maximum mills efficiently.",
  keywords: "rice mill, route planner, Ishwarganj, Mymensingh, Bangladesh, ChaalKhata, sales route",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${openSans.variable} h-full`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
