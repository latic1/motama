// Names and towns are typed by whoever makes an account, and anyone can make
// one with someone else's email address. These stop them being used to write
// their own message, or a link, in an email Mottama sends to that person.

/** On one line, without hidden characters (accents are kept). */
export const oneLine = (s: string) => s.replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, " ").replace(/[\p{Cf}\p{Default_Ignorable_Code_Point}]/gu, "").replace(/\s+/g, " ").trim();

/** A web or IP address, email address or phone number, including lookalike characters and letters with combining marks. */
const looksLikeContact = (s: string) => /[/\\@:<>]|www\.|[\p{L}\p{M}\p{N}][.。](\p{L}\p{M}*){2,}|(\p{Nd}+[.。]){3}\p{Nd}|(\p{Nd}[\s().\p{Pd}−]*){5,}/iu.test(s.normalize("NFKC"));

const MAX_NAME = 121; // the sign-up form allows 60 + 60, and a space

/** The name to save, or null if it isn't just a name. */
export function readName(s: string) {
  const name = oneLine(s);
  return name && name.length <= MAX_NAME && !looksLikeContact(name) ? name : null;
}
export const NAME_ERROR = "Please enter just your name, with a space after any full stop.";

/** Something a customer typed, for use in an email. "" when it can't be used. */
export function forEmail(s: string) {
  const t = oneLine(s);
  return t.length <= 60 && !looksLikeContact(t) ? t : "";
}

/** "Hello Ama," or just "Hello," */
export const greeting = (name: string) => (forEmail(name) ? `Hello ${forEmail(name)},` : "Hello,");
