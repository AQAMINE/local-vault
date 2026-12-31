# Security design

Local Vault edits one encrypted file in the browser. It has no server, no account and no
analytics. This document says how it protects the data, and what it cannot protect.

## Cryptography

| Part | Choice |
| --- | --- |
| Key derivation | Argon2id from libsodium (`libsodium-wrappers-sumo` 0.8.4), 64 MiB, 3 passes, parallelism 1 |
| Salt | 16 random bytes, new for every vault |
| Encryption | AES-256-GCM from the Web Crypto API, 128-bit tag |
| Nonce | 12 random bytes, new for every encryption |
| Random numbers | `crypto.getRandomValues()` and `crypto.randomUUID()` |

- The whole payload is encrypted as one block. The file shows only the format, the version, the
  Argon2id settings, the salt, the nonce and the approximate size of the content.
- All that visible data is authenticated (AAD), as a JSON array in a fixed order. Changing any of
  it makes decryption fail.
- A wrong password and a damaged file give the same error, because AES-GCM cannot tell them apart.
- libsodium was audited in 2017 (versions 1.0.12 and 1.0.13). That audit does not list the
  WebAssembly build, so our tests also compare its output with the reference Argon2 code.
- 64 MiB with 3 passes is above the OWASP minimum. On the target Mac it takes at most about 0.12
  seconds, estimated from a unit test that runs it five times in 0.58 seconds (Node.js, 2026-12-28).

## Master password

- A new master password needs at least 12 characters and the highest score (4 of 4) of the `zxcvbn-ts`
  estimator: more than 10 billion guesses. It knows common passwords, keyboard patterns, dates and
  repetitions. Its word lists are part of the application, so nothing is sent anywhere.
- **The score is an estimate.** The word lists have mostly English words and leaked passwords. A name or a
  phrase that people who know you could guess can still score as strong.
- Vaults made before this check still open with their password, even if it is weak.
- Changing the password checks the current one, then makes a new salt and a new key. The next save
  encrypts everything with the new key. Until then the file keeps the old password.
- **Old copies keep the old password.** This includes backups, exports and synced versions. If somebody
  has the old password and an old copy, they can read what was in it. Then change those passwords too.
- The password generator uses `crypto.getRandomValues()` without favoring any character.

## Malicious files

- Files over 15 MB are refused before they are read.
- The structure, the versions and the Argon2id settings are checked before any key derivation. A
  file can ask for at most 256 MiB and 10 passes.
- Unknown fields are refused, both in the file and in the decrypted records.
- Website addresses become links only if they use `http` or `https`.

## Keys and memory

- The master password goes from the form to a worker that runs Argon2id once and is then stopped.
  The form is emptied when it is submitted.
- The raw key bytes are overwritten after the browser has imported them as a key that scripts cannot
  read back. That key is held in a private field and never reaches React.
- Locking drops the key and all decrypted records, closes open forms and clears a copied secret.
- **Memory erasure is not guaranteed.** JavaScript text cannot be overwritten, and the browser
  decides when to free memory. Traces can stay in memory, swap files or crash reports.

## What the browser stores

Only two settings, and only after you choose them yourself: `local-vault-theme` (`light` or `dark`) and
`local-vault-language` (`en`, `fr` or `ar`). Choosing the Auto theme removes the first. Nothing about the vault is ever put in browser storage.

## Imported password files

A CSV file from a browser holds every password as readable text. The application reads it in memory only,
but cannot delete it from your disk. Delete it yourself after saving, also from the trash, from
backups and from synced folders.

## Trash and old passwords

Deleting an entry moves it to the trash, and changing a password keeps the old one (the last 10). Both
stay in the encrypted file. Trash older than 30 days is removed when the vault is opened, and
leaves the file at the next save. To remove a secret now, delete it from the trash and save. Old copies
of the file still have it.

The date of the last backup is also in the encrypted part. It means only that you confirmed the copy: the
application cannot check that the copy still exists.

## Icons

The logos and symbols are part of the application. Nothing is downloaded, so no website learns which
services you use. At an import, the icon is chosen from the address, on your computer. The choice is encrypted with the rest of the entry.

## Notes

The text of a secure note is hidden until you show it. Search does not look at it, because a match would
reveal part of it. The titles and the tags are visible while the vault is unlocked, so do not put a
secret there. Everything is encrypted in the file.

## Features of the browser itself

- **Translation:** the page asks the browser not to translate it, because a translation service could
  receive the text on the screen. Do not start a translation by hand. Use the language setting.
- **Password manager:** the browser may offer to save the master password. Refuse, because it would then
  be stored outside this application.

- **Security code of a card (CVV):** the application can store it if you type it. It is encrypted like the card
  number, and hidden until you show it. But the code exists to prove that you hold the card: with it, somebody
  who opens your vault has all they need to pay online. Leave it empty to avoid that. There is no field for a PIN.
- **Cards:** the fields of a new card tell the browser what they are, so that it can fill them in or scan a
  card. The browser may then also offer to save that card. Refuse, for the same reason. The application
  cannot prevent the question.

## Camera

The camera is used only if you ask for the color of a card, and only while that window is open. The browser
asks for permission first. The application reduces the picture to 24 by 15 points in memory, where no text can
be read, and keeps only one color. It never makes a file of it, and it has no network access to send it. The
headers allow the camera for this application only (`camera=(self)`), not for other sites.

## Automatic lock

The vault locks after 1, 5, 15 or 30 minutes without input (5 by default), also when the computer
was asleep. Unsaved changes are encrypted with the vault key and stay in memory until you unlock
again. They are lost if the page is closed or reloaded. Text in a form that is still open is not kept.

## Content security policy

The built application contains a policy that allows only its own scripts, styles, images and font, and no network
connections, forms, frames or inline code. `npm start` and the Docker image also send the headers in
`security-headers.ts`. If you host the files on another server, configure the same headers there:
the policy in the page cannot block framing and does not cover the Argon2id worker.

The headers include `'wasm-unsafe-eval'`, because the worker needs it to start WebAssembly. It does
not allow JavaScript `eval()`, and the policy in the page itself does not include it.

**Use `npm start` or Docker for real data.** The development server (`npm run dev`) has no such policy.

## What this cannot protect against

- **A compromised computer:** malware can record the keyboard, the screen or the memory.
- **Browser extensions:** one with access to the page can read what you see and type. Use a browser
  profile without extensions for the vault.
- **Developer tools:** anyone at the unlocked page can read the decrypted records.
- **A malicious update:** whoever can change the application's files or its dependencies can steal the
  master password. Use a copy you built yourself, and review updates. The same is true for a Docker image,
  and for a shared site: everyone who uses it trusts the person who runs it.
- **Cross-site scripting (XSS):** the policy and React's escaping make it hard, but code running in
  the page would have full access while the vault is unlocked.
- **A weak or forgotten master password:** someone with the file can try passwords offline, and there
  is no recovery.
- **An old copy of the file:** the application cannot tell that a valid file is not the newest one.

For these reasons the application does not claim to be "zero-knowledge".

## Browser limits

- Opening and saving in place needs the File System Access API (Chrome, Edge). Other browsers use
  import and export.
- The browser asks for permission before the first write to an opened file. There is no automatic
  saving.
- The application refuses a change that would make the vault larger than the 10 MB it can save.
- A page cannot see whether a download succeeded, so it asks you to confirm.
- The clipboard can be cleared only while the page has focus. Firefox and Safari also ask for a click or a
  key press in the page. A message tells you when clearing waits for that. Clipboard history tools may keep a copy.

## Checking the dependencies

`npm run check:deps` looks for known vulnerabilities and verifies the registry signatures of the
installed packages. The application ships five direct dependencies: `react`, `react-dom`,
`libsodium-wrappers-sumo`, `@zxcvbn-ts/core` and `@zxcvbn-ts/language-common`. The last two also use
`fastest-levenshtein` and `@zxcvbn-ts/dictionary-compression`. They see a new master password while it is
typed, so review their updates with the same care.
