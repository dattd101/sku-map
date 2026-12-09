import type { Metadata } from 'next';
import 'maplibre-gl/dist/maplibre-gl.css';
import '../src/ui/styles/globals.css';
export const metadata: Metadata = { title: 'Bản đồ Việt Nam', description: 'Bản đồ vector 2D Việt Nam' };
export default function Layout({children}: Readonly<{children: React.ReactNode}>) {
  return <html lang="vi"><body>{children}</body></html>;
}
