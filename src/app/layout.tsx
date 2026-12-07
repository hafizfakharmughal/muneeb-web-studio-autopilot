import "./globals.css";
export const metadata = { title: "Muneeb Web Studio Autopilot", description: "Autonomous web agency" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ur"><body>{children}</body></html>;
}
