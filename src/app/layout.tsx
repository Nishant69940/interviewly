import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Interviewly — Technical Mock Interviews & SQL Studio",
  description:
    "A calm technical interview studio for computer science students. Practise voice or text rounds across seven CS & LLD tracks, drill production incidents, grill your resume, and inspect live SQL query plans.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,300;0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,300;1,6..72,400;1,6..72,500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-[#F5F3EE] text-[#141916] antialiased selection:bg-[#113D2E]/15 selection:text-[#113D2E]">
        {children}
      </body>
    </html>
  );
}
