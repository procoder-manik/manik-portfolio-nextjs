import { NextResponse } from 'next/server';
import { adminRoute } from '@/lib/server-auth';
import { dbConnect, hasDB } from '@/lib/db';
import { Order, Message, FormEntry, Customer } from '@/lib/models';
import { serialize } from '@/lib/utils';
import { can } from '@/lib/roles';
import { ORDER_STATUS } from '@/lib/options';

/* The bell in the admin top bar: the latest messages, form answers, orders and sign-ups, newest first.
   The browser remembers when you last opened the bell; anything newer counts as new. */
export const GET = adminRoute(async (req, ctx, admin) => {
  if (!hasDB() || !can(admin.role, 'shop')) return NextResponse.json({ items: [] });
  await dbConnect();
  const [msgs, entries, orders, customers] = await Promise.all([
    Message.find().select('name message read createdAt').sort({ createdAt: -1 }).limit(10).lean(),
    FormEntry.find({ status: { $ne: 'spam' } }).select('name email formName status createdAt').sort({ createdAt: -1 }).limit(10).lean(),
    Order.find().select('number status amount currency package.name customer.name createdAt updatedAt').sort({ updatedAt: -1 }).limit(10).lean(),
    Customer.find().select('name email createdAt').sort({ createdAt: -1 }).limit(5).lean().catch(() => []),
  ]);
  const items = [
    ...msgs.map((m) => ({ id: `m${m._id}`, type: 'message', title: `${m.name || 'Someone'} sent a message`, body: m.message?.slice(0, 120), href: '/admin/messages', at: m.createdAt, unread: !m.read })),
    ...entries.map((e) => ({ id: `e${e._id}`, type: 'entry', title: `New answer to ${e.formName || 'a form'}`, body: e.name || e.email || '', href: '/admin/entries', at: e.createdAt, unread: e.status === 'new' })),
    ...orders.map((o) => ({ id: `o${o._id}${o.status}`, type: 'order', title: `${o.package?.name || 'Order'}: ${ORDER_STATUS[o.status]?.label || o.status}`, body: [o.customer?.name, o.number && `#${o.number}`].filter(Boolean).join(', '), href: `/admin/orders/${o._id}`, at: o.updatedAt || o.createdAt, unread: ['verifying', 'paid'].includes(o.status) })),
    ...customers.map((c) => ({ id: `c${c._id}`, type: 'customer', title: `${c.name || c.email} created an account`, body: c.email, href: '/admin/customers', at: c.createdAt, unread: false })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 20);
  return NextResponse.json(serialize({ items }));
});
