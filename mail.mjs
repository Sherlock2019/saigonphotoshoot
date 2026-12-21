// Sends one plain-text email through the owner's own mailbox (Gmail: an "app password", not the normal password).
// No dependency. MAIL_TEST=port talks to a local test server without encryption.
import tls from 'node:tls';
import net from 'node:net';
const b64 = s => Buffer.from(s, 'utf8').toString('base64');
export const isMail = s => /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(String(s || '').trim());
export function sendMail({ user, pass }, to, subject, text) {
  return new Promise((ok, no) => {
    if (!isMail(user) || !isMail(to)) return no(new Error('bad address'));
    const test = +process.env.MAIL_TEST, host = user.endsWith('@outlook.com') ? 'smtp-mail.outlook.com' : 'smtp.gmail.com';
    const c = test ? net.connect(test, '127.0.0.1') : tls.connect({ host, port: 465, servername: host });
    const head = ['From: "Saigon Photo Shoot Admin" <' + user + '>', 'To: <' + to.trim() + '>', 'Subject: =?UTF-8?B?' + b64(subject.replace(/\s+/g, ' ').slice(0, 150)) + '?=', 'Date: ' + new Date().toUTCString(), 'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', 'Content-Transfer-Encoding: base64'];
    const steps = [['220', 'EHLO saigonphotoshoot'], ['250', 'AUTH PLAIN ' + b64('\0' + user + '\0' + pass)], ['235', 'MAIL FROM:<' + user + '>'], ['250', 'RCPT TO:<' + to.trim() + '>'], ['250', 'DATA'], ['354', head.join('\r\n') + '\r\n\r\n' + b64(text).replace(/.{76}/g, '$&\r\n') + '\r\n.'], ['250', 'QUIT']];
    let buf = '', i = 0; const end = e => { c.destroy(); e ? no(e) : ok(); };
    c.setTimeout(15000, () => end(new Error('no answer'))); c.on('error', end); c.on('close', () => no(new Error('closed')));
    c.on('data', d => { buf += d; let m; while ((m = buf.match(/^(?:\d{3}-[^\n]*\n)*(\d{3}) [^\n]*\n/))) { buf = buf.slice(m[0].length); if (i >= steps.length) return; if (m[1] !== steps[i][0]) return end(new Error(m[1] === '535' || m[1] === '534' ? 'password' : 'refused ' + m[1])); c.write(steps[i][1] + '\r\n'); if (++i === steps.length) return end(); } });
  });
}
