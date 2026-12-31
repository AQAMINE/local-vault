# Implementation report

Date: 2026-12-29. Scope: phases 1 to 7 of the specification, and the features added after it.

## Result

The application is functionally complete. All automated tests pass and the production build works.
No critical security issue is known. This is based on our own review and tests, not on an independent
audit. Four points still need a check by hand (see "Open points").

## Test results

Run on the target Mac before the modern interface was added:

| Check | Result |
| --- | --- |
| `npm run typecheck` | No errors |
| `npm test` | 161 passed, 12 files |
| `npm run build` | Works |
| `npm run test:e2e` | 13 passed, in Playwright's Chromium |
| `npm audit` | 0 vulnerabilities |
| `npm audit signatures` | 96 of 96 packages have verified signatures |

A clean installation (`npm ci`) from the same lock file was also tested on Linux: the 161 unit tests
and the build pass.

## Definition of done

| Requirement | Shown by |
| --- | --- |
| Create, import and unlock vault files | `vault.test.ts`, `e2e/workflow.spec.ts` |
| Both categories in one vault | `e2e/workflow.spec.ts` |
| All password and card operations | `password.service.test.ts`, `PasswordSection.test.tsx`, `card.service.test.ts`, `CardSection.test.tsx` |
| Data is encrypted before export or save | `vault.test.ts`, `e2e/workflow.spec.ts` |
| Wrong passwords fail | `crypto.test.ts`, `vault.test.ts`, `e2e/workflow.spec.ts` |
| Tampered files are rejected | `crypto.test.ts`, `malicious-files.test.ts` |
| Changes survive a reload and a new import | `e2e/workflow.spec.ts` |
| Locking clears the application state | `vault.test.ts`, `draft.test.ts`, `e2e/passwords.spec.ts`, `e2e/security.spec.ts` |
| Nothing about the vault in browser storage or the console | `e2e/security.spec.ts`, `e2e/app.spec.ts`, `source-rules.test.ts` |
| Malicious files cannot exhaust the computer | `malicious-files.test.ts`, `crypto.test.ts` |
| Unsaved changes are not silently lost | `vault.test.ts`, `draft.test.ts`, `e2e/vault.spec.ts` |

The Argon2id output is compared with values from the reference C implementation. Unit tests run the
real Argon2id code without the worker, because Vitest has no workers. The browser tests cover the worker.

## Open points

1. **Saving with the real macOS file window.** Automated tests cannot use that window, so they use
   real file handles from the browser's private storage. Try once: save, change, save again, lock, reopen.
2. **Argon2id timing in the browser on the Mac.** The estimate is 0.12 to 0.13 seconds, from unit
   tests in Node.js. A measurement in Chrome is still missing.
3. **Safari on macOS.** Safari's engine was tested on Linux (see the second review), not Safari itself.
4. **French and Arabic texts.** They still need to be read by someone who speaks the languages.

## Changes after the first report

- The Save button is always visible. It asks for a file only if none is open for writing yet.
- Modern interface: light and dark themes, a tab each for passwords and cards, a toolbar for the file,
  windows for the master password and forms, and messages for every result. The encryption and the
  file format did not change. With it, 171 unit tests and 18 browser tests pass on the target Mac.
- The theme is the only setting kept in browser storage. See SECURITY.md.
- Only one form can be open at a time now, so the browser test with two open forms was removed.
- Password generator, a check that refuses weak master passwords, and changing the master password. The
  file format did not change: `change-password.test.ts` opens a file made by the previous version. With
  this, 203 unit tests and 19 browser tests pass on the target Mac, with 0 known vulnerabilities and
  100 of 100 packages with verified signatures.
- Icon picker with a search box for passwords. The content of a vault is now at version 2, which adds the
  icon. Older vaults are upgraded when they are opened, and written as version 2 at the next save.
  After that, an older copy of the application refuses them. 212 unit tests and 20 browser tests
  pass on Linux.
- Password health page, import from a browser's CSV file, trash, old passwords, and a backup reminder. The
  content of a vault is now at version 3. `change-password.test.ts` opens real files of versions 1 and 2.
  After the next save, an older copy of the application refuses the file. Deleting no longer asks first,
  because the trash can undo it. 247 unit tests and 23 browser tests pass on Linux. They still have to be
  run on the Mac. The import was tested with files we wrote in each browser's layout, not with a real export.

- Secure notes, tags, French and Arabic, and keyboard shortcuts. The content of a vault is now at version 4.
  `change-password.test.ts` opens real files of versions 1 to 3. After the next save, an older copy of
  the application refuses the file. No package was added. 272 unit tests and 27 browser tests pass on
  Linux. They still have to be run on the Mac.

- Docker image: nginx 1.30 as a normal user, on a read-only file system, with the headers made from
  `security-headers.ts` at the build. The 27 browser tests also pass against the container on Linux (Intel).
  The ARM image was built, but not started. Docker on the Mac is not tested yet.
- The browser test for the shortcuts pressed Ctrl on a Mac, where the application uses ⌘, so it failed
  there. The test is corrected. The application did not change.

- GitHub Actions runs the type check, the unit and browser tests, the dependency check and the Docker image
  (Intel and ARM) after every push. The browser tests run on Linux there, not on a Mac.

- Import: a list to choose from, with a search and filters, and a question for each account that the vault
  already has, also an identical one: replace, keep both, or do not import. The answers are on the row.
  Identical ones are left out unless you choose otherwise.
  A password never replaces a saved one without that answer. Before, the same account with
  another password was added a second time without a word. The CSV reader was tested with commas, quotes,
  spaces, line breaks, accents and Arabic inside passwords and kept all of them. A file in another
  encoding than UTF-8 is now refused, because it would change letters without a warning. The content of
  the vault is still at version 4. 289 unit tests and 29 browser tests pass on Linux, and the import
  also passes in Firefox and WebKit on Linux.

- Cards (2026-12-31): the fields of a new card carry the marks that browsers look for, so that Safari's card
  scan can also fill in the name and the expiry date. **Not tested on an iPhone:** Apple does not publish how the scan
  chooses its fields. A card can have a color, chosen by hand or taken with the camera.
- **Changed security header:** `Permissions-Policy` now has `camera=(self)` instead of `camera=()`, only for that
  color. A photo through a file field would not need it, but iOS then writes the photo to a temporary file.
  The live picture stays in memory. Tested in Chromium with a film in place of a camera: the color is
  right, and the camera stops when the window closes. Not tested with a real camera.
- The content of the vault is now at version 5. Files of versions 1 to 4 still open. After a save, an older copy
  of the application refuses the file. 300 unit tests and 30 browser tests pass on Linux.
- Notes (2026-12-31): a note can have a color too. The content of the vault is now at version 6. Files of versions 1 to 5
  still open, also those saved by the version with card colors. That version refuses a file saved by this one.
  302 unit tests and 30 browser tests pass on Linux.
- Cards (2026-12-31): Safari's card scan filled in the family name only on the owner's iPhone. The month and the
  year are now one field, marked as an expiration date, and the French label of the name changed. **Not tested on an
  iPhone:** this is the most likely cause, not a proven one.
- **Changed from the first request:** a card can have a security code (CVV). The first request excluded it, and the
  owner then asked for it as an optional field. A PIN is still refused. The content of the vault is now at version 7.
  Files of versions 1 to 6 still open. After a save, an older copy of the application refuses the file.
  316 unit tests and 30 browser tests pass on Linux.
- Phone layout (2026-12-31): screens up to 720 pixels wide have their own navigation at the bottom, short lists, and
  windows that come from the bottom. The vault format and the security code did not change. Tested in Chromium with a
  touch screen at 320, 360 and 390 pixels, in the three languages. **Not tested on an iPhone:** the position above
  the keyboard and the space around the camera follow the browser's own values, but only a phone can confirm them.

## Second security review (2026-12-29)

We read all the code again and fixed three problems:

1. **Copied secrets stayed in the clipboard in Firefox and Safari's engine.** They refuse to clear it
   without a click. The application now clears it at the next click or key press, and says so.
2. **The browser could offer to translate the page,** which can send the text on the screen to a
   translation service. The page now asks the browser not to.
3. **A vault over the size limit could not be saved,** and that also stopped the automatic lock. The
   change that would make it too large is now refused.

`npm audit` reports 0 known vulnerabilities. This is still our own review, not an independent audit.

The production build was also driven through the whole workflow in Firefox 162 and WebKitGTK 2.52.6
(Safari's engine) on Linux: create, copy, export, lock, reopen, import, change the master password,
notes, tags, Arabic, shortcuts and clearing the clipboard. There were no errors and no violations of the
content security policy. That script is not part of the project: `npm run test:e2e` uses Chromium only.

## Differences from the suggested structure

- `base64.ts` and `envelope-validator.ts` are separate, so each check exists in one place.
- Argon2id runs in a worker (`argon2.worker.ts`, `argon2.client.ts`), so the page stays responsive and
  the worker's copy of the master password can be released.
- `vault-validator.ts` became `envelope-validator.ts` for the file and `vault-schema.ts` for the content.
- There is no `secure-cleanup.ts`. Each function overwrites the bytes it created, and locking drops the
  session object. A separate file would suggest a guarantee that JavaScript cannot give.
- There is no `routes/` folder, because the application has one screen.

## Known limitations

- JavaScript cannot guarantee that secrets are erased from memory.
- Text in a form that is open when the automatic lock starts is lost.
- Unsaved changes are lost if the page is closed, reloaded or crashes.
- The clipboard can be cleared only while the page has focus.
- A vault can hold about 10 MB of data and 10,000 records of each kind.

[SECURITY.md](SECURITY.md) has the complete list, with the threat model.
