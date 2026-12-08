import Script from 'next/script';
import { WIDGET_SRC } from '@/lib/quick-contact';

/* Loads the quick contact widget on every public page. */
export default function QuickContact({ config }) {
  const json = JSON.stringify(config).replace(/</g, '\\u003c');
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `window.mhContactConfig=${json};` }} />
      <Script src={WIDGET_SRC} strategy="afterInteractive" />
    </>
  );
}
