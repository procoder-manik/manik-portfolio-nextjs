// The sign-in page belongs to the installable admin app too.
export const metadata = { title: 'Sign in', robots: { index: false, follow: false }, manifest: '/admin.webmanifest', appleWebApp: { capable: true, title: 'MH Admin', statusBarStyle: 'black-translucent' }, icons: { apple: '/admin-apple-icon.png' } };
export const viewport = { themeColor: '#0a1230', viewportFit: 'cover' };
export default function LoginLayout({ children }) { return children; }
