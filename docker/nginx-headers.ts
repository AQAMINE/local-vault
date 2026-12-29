import { SECURITY_HEADERS } from "../security-headers.ts";

/** Prints the security headers for nginx, so they are written in one place only. */
for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
  if (/["\\$\r\n]/.test(value)) throw new Error(`${name} has a character that nginx would change.`);
  console.log(`add_header ${name} "${value}" always;`);
}
