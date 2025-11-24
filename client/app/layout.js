import "@/styles/globals.css";

export const metadata = {
  title: "ChatBox Live",
  description: "Real-time chat application built with Next.js and Socket.IO"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
