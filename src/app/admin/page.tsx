import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { ADMIN_SESSION_COOKIE, adminSecrets, verifySessionToken } from "@/lib/admin-auth";
import { listMessages } from "@/lib/messages-db";
import { AdminLogin } from "@/components/admin-login";
import { AdminReplyForm } from "@/components/admin-reply-form";
import { Text } from "@/components/preferences";
import { logout } from "./actions";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const dateFormat = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Los_Angeles" });

export default async function AdminPage() {
  const secrets = adminSecrets();
  const session = await cookies();
  const authorized = secrets ? verifySessionToken(session.get(ADMIN_SESSION_COOKIE)?.value, secrets) : false;

  if (!secrets || !authorized) return <div className="contact-page">
    <header className="header center"><Link href="/" className="link back-link"><Text id="back_home" /></Link></header>
    <main><section className="section contact center" id="admin"><div className="contact-wrapper admin-wrapper">
      <h2 className="section__title"><Text id="admin_title" /></h2>
      <p className="contact__intro">{secrets ? <Text id="admin_login_intro" /> : <Text id="admin_unavailable" />}</p>
      {secrets && <AdminLogin />}
    </div></section></main>
  </div>;

  let messages: Awaited<ReturnType<typeof listMessages>>;
  try {
    messages = await listMessages();
  } catch {
    return <div className="contact-page">
      <header className="header center"><Link href="/" className="link back-link"><Text id="back_home" /></Link></header>
      <main><section className="section contact center" id="admin"><div className="contact-wrapper admin-wrapper">
        <h2 className="section__title"><Text id="admin_title" /></h2>
        <p className="field-error" role="alert"><Text id="admin_load_error" /></p>
        <div className="admin-toolbar">
          <form action={logout}><button type="submit" className="btn btn--plain"><Text id="admin_logout" /></button></form>
        </div>
      </div></section></main>
    </div>;
  }
  return <div className="contact-page">
    <header className="header center"><Link href="/" className="link back-link"><Text id="back_home" /></Link></header>
    <main><section className="section contact center" id="admin"><div className="contact-wrapper admin-wrapper">
      <h2 className="section__title"><Text id="admin_title" /></h2>
      <p className="contact__intro"><Text id="admin_page_intro" /></p>
      <div className="admin-toolbar">
        <p className="admin-count"><Text id="admin_count_prefix" />{messages.length}</p>
        <form action={logout}><button type="submit" className="btn btn--plain"><Text id="admin_logout" /></button></form>
      </div>
      {messages.length === 0
        ? <p className="admin-empty"><Text id="admin_empty" /></p>
        : <div className="admin-table-wrap"><table className="admin-table">
          <thead><tr>
            <th scope="col"><Text id="admin_th_name" /></th>
            <th scope="col"><Text id="admin_th_email" /></th>
            <th scope="col"><Text id="admin_th_message" /></th>
            <th scope="col"><Text id="admin_th_replies" /></th>
            <th scope="col"><Text id="admin_th_date" /></th>
          </tr></thead>
          <tbody>{messages.map(message => <tr key={message.id}>
            <td data-label="name">{message.visitor.name}</td>
            <td data-label="email"><a href={`mailto:${message.visitor.email}`}>{message.visitor.email}</a></td>
            <td className="cell-message" data-label="message">{message.body}</td>
            <td className="cell-replies" data-label="replies">
              {message.replies.length === 0
                ? <p className="admin-no-replies"><Text id="admin_no_replies" /></p>
                : <ul className="admin-reply-list">{message.replies.map(reply => <li key={reply.id}>
                  <p className="admin-reply-body">{reply.body}</p>
                  <p className="admin-reply-meta">{reply.author} · {dateFormat.format(reply.createdAt)}</p>
                </li>)}</ul>}
              <AdminReplyForm messageId={message.id} />
            </td>
            <td className="cell-date" data-label="date">{dateFormat.format(message.createdAt)}</td>
          </tr>)}</tbody>
        </table></div>}
    </div></section></main>
  </div>;
}
