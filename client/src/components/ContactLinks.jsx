// Email and phone as mailto: / tel: links. Clicks don't bubble, so using a link inside
// a selectable row doesn't also select the row.
export default function ContactLinks({ email, phone, fallback = "—" }) {
  if (!email && !phone) return fallback;
  const link = { color: "inherit", textDecoration: "underline" };
  const stop = (e) => e.stopPropagation();
  return (
    <>
      {email && <a href={`mailto:${email}`} style={link} onClick={stop}>{email}</a>}
      {email && phone && " · "}
      {phone && <a href={`tel:${String(phone).replace(/[^0-9+]/g, "")}`} style={link} onClick={stop}>{phone}</a>}
    </>
  );
}
