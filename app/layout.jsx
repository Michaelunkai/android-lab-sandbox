export const metadata = {
  title: "Android Lab",
  description: "A safe pre-device Android testing workspace.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
