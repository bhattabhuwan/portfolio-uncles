export function gmailHref(email) {
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=Consultancy%20inquiry`;
}
