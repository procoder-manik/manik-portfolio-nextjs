/* Settings the quick contact widget (public/quick-contact.js) needs, built from Site and contact.
   WhatsApp needs a number to pre-fill a message: a wa.me link's number, otherwise the phone number. */
export const WIDGET_SRC = '/quick-contact.js?v=1';

export function waNumber(site = {}) {
  const m = String(site.whatsapp || '').match(/(?:wa\.me\/|phone=)\+?(\d{8,15})/);
  return m ? m[1] : String(site.phoneTel || site.phone || '').replace(/\D/g, '');
}

export function widgetConfig(site = {}, extra = {}) {
  const owner = String(site.name || 'Manik Hossain').split(' ')[0];
  return { owner, siteName: `${site.name || 'Manik Hossain'} portfolio`, email: site.email || '', wa: waNumber(site), home: '', ...extra };
}
