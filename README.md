# Local Vault

A manager for passwords, credit cards and secret notes that runs entirely in your browser. Everything is stored in one
encrypted `.vault` file that you keep. There is no server, account, tracking or network access.

Read [SECURITY.md](SECURITY.md) for the design, the threat model and the limits, and
[REPORT.md](REPORT.md) for the test results and the open points.

## Install

You need Node.js 22.22.2 or later in version 22, 24.15 or later in version 24, or 26 and above.

```bash
npm ci
npx playwright install chromium   # only for the browser tests
```

## Use

```bash
npm start
```

This builds the application and serves it at <http://127.0.0.1:4173> with all protections on. Only
your own computer can reach that address. Stop it with Ctrl+C.

1. **Create new vault** asks for a master password of at least 12 characters and refuses one that is
   easy to guess. It cannot be recovered.
2. **Add** passwords, cards and notes, each on their own tab, or **Import** your passwords from a browser. **Generate** makes a random
   password, and **Choose icon** gives an entry a logo or a symbol. They exist only in memory until you save.
3. **Save** (Chrome, Edge) asks where to write the file the first time, then keeps using it. In other
   browsers, it downloads the file: check your downloads, then click **The file is there**.
4. **Lock** when you finish. The vault also locks by itself when you are inactive.
5. To **reopen** it, use **Open vault**, then enter the master password. In Chrome and Edge, Save then
   writes to the same file. **Import a copy** leaves the original file untouched, so the first Save
   asks where to write.

The colors are light from 07:00 to 19:00 and dark otherwise, by your computer's clock. The sun or moon
button and **Settings** let you choose one yourself. Settings also has the language (English, French or
Arabic; the first time, it follows your browser) and the two delays: for the automatic lock, and for
clearing copied secrets.

To change the master password, open **Settings** while the vault is unlocked, then save. Older copies of
the file still open with the old password, so make a new backup and delete them.

Keep a backup of the `.vault` file. Without the file or the master password, the data is gone. The
application reminds you if you have no backup after a day, or if the last one is over 30 days old and
something changed since. **Export a copy** makes one: keep it on another device, such as a USB key.

### Import from a browser

**Import** reads the CSV file that Chrome, Edge, Firefox or Safari makes, and lists every password in it.
Select the ones you want. Nothing is added before you press **Import** under the list.

- An account counts as a **duplicate** if the website and the username are the same. `www.` and capital
  letters do not matter. Rest the mouse on it, or press **Duplicate**, to compare both versions.
- Every duplicate has three buttons: **Replace** (the old password stays under **Old passwords**), **Keep
  both**, or **Do not import**. The line above the list answers for all the duplicates that are shown. If a
  selected duplicate has no answer yet, the application asks before it imports.
- **Identical** means that your vault already has the same password for that account. It is not imported
  unless you choose so.
- Several browser profiles: choose **Import another file** after each one.

That file is not encrypted: save the vault, then delete the file and empty the trash of your computer.

### On a phone

- The pages, **Save** and the round **+** button are at the bottom, near the thumb. **Save** appears only when
  something is not saved yet.
- Tap an entry to see it, copy from it, change it or delete it. The password list also has a copy button.
- Exporting a copy, opening another vault and the settings are in the menu at the top.
- On an iPhone, **Share**, then **Add to Home Screen**, puts the application next to the others, with its own icon.

### Cards

- **Scan with the browser:** on an iPhone, tap the card number and choose Safari's own card scan. The form
  marks the number, the name and the expiry date for it. Check what it filled in: it can miss a name or a date
  that is hard to read on the card.
- **Expiration date:** one field. `05/31`, `05/2031` and `0531` all work.
- **Security code (CVV):** optional. It stays hidden on the card until you show it, and it is encrypted with the
  rest. With it, somebody who opens your vault has all they need to pay online. Never store the PIN.
- **Color:** a card gets a drawing by default. You can choose a color instead, or take it from the real card
  with the camera. Only the color is kept, never a picture.

### Notes and tags

- **Notes** are for other secrets: a Wi-Fi code, a licence key or an ID number. The text is hidden until you
  show it. Search looks at the title and the tags, not at the secret text.
- **Tags**, such as Work, Family or Bank, sort passwords, cards and notes. An entry can have up to 10. The
  buttons above a list show only the entries with one tag.
- A note can have a **color**. By default it has none.

### Keyboard shortcuts

| Action | Mac | Windows and Linux |
| --- | --- | --- |
| Search | ⌘ K | Ctrl + K |
| Save | ⌘ S | Ctrl + S |
| Lock | ⌥ L | Alt + L |

They work while the vault is unlocked and no window of the application is open.

### Health, trash and old passwords

- **Health** lists passwords that are weak, used more than once, or not changed for a year.
- **Trash** keeps deleted passwords, cards and notes for 30 days. You can restore them, or delete them forever.
- Each password keeps its last 10 old values, under **Old passwords**.

## Run with Docker

You need only Docker, not Node.js. In this folder:

```bash
docker compose up --build -d
```

Then open <http://127.0.0.1:8080>. Only your own computer can reach it. Stop it with
`docker compose down`. To update nginx and Node.js too, run `docker compose build --pull` first.

- **Your vault is not in the container.** The container only serves the application. The `.vault` file
  stays where you save it, so you can delete the container without losing anything.
- **Any other address needs HTTPS.** Browsers allow the encryption only over HTTPS or on your own
  computer, so `http://192.168.1.10:8080` does not work. On a server, put a reverse proxy with a
  certificate in front of port 8080, and let it pass the security headers on unchanged.
- The container runs without administrator rights and on a read-only file system. It sends the same
  security headers as `npm start` and keeps no record of visits.

To build one image for both Intel/AMD and ARM computers and send it to a registry:

```bash
docker buildx build --platform linux/amd64,linux/arm64 -t <registry>/local-vault:1.0 --push .
```

## Develop

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server at <http://127.0.0.1:5173>. It has no content security policy, so use fake data only |
| `npm run typecheck` | Strict TypeScript check |
| `npm test` | Unit and component tests (Vitest) |
| `npm run test:e2e` | Production build, then browser tests (Playwright) |
| `npm run check:deps` | Known vulnerabilities and registry signatures of the packages |

GitHub runs all of these checks after every push (`.github/workflows/tests.yml`). It also builds and starts
the Docker image on an Intel and an ARM computer. The results are in the **Actions** tab of the repository.

## Build

```bash
npm run build
```

The result is in `dist/`, as static files. If you host them on another server, serve them over HTTPS
from the root of a domain, and send the headers listed in `security-headers.ts`. Web Crypto does not
work over plain HTTP, except on your own computer.

## Structure

```
security-headers.ts        Content security policy and HTTP headers
Dockerfile, compose.yaml   Build and run the container
docker/                    nginx settings, and the script that gives them the headers
src/
  main.tsx                 Starts React
  app/App.tsx              Puts the screens and windows together
  styles/global.css        Every color, for both themes, and the base styles
  components/
    common/                Shared building blocks: buttons, fields, windows, messages, icons
    layout/                Top bar with the tabs
    vault/                 Start screen, toolbar, and the create, unlock and settings windows
  core/                    No React in here
    crypto/
      crypto.types.ts      Envelope types and safe errors
      base64.ts            Strict Base64
      envelope-validator.ts  Checks the file structure and the Argon2id limits
      argon2.service.ts    Argon2id (libsodium)
      argon2.worker.ts     Runs it in a background worker
      argon2.client.ts     Starts and stops the worker
      key-manager.ts       Master password to a key that cannot be exported
      encryption.service.ts  AES-256-GCM with authenticated metadata
    vault/
      vault.types.ts       Record types and safe errors
      vault-schema.ts      Checks the decrypted records
      vault-migration.ts   Upgrades older versions
      vault-trash.ts       Delete, restore, and remove after 30 days
      vault-backup.ts      Decides when to remind about a backup
      vault-parser.ts      File text to envelope, and payload to bytes
      vault-file-access.ts   Open, save and download files
      vault-manager.ts     Create, import, unlock, save, export, lock
    security/
      session-manager.ts   Holds the key and the records while unlocked
      inactivity-lock.ts   Detects inactivity
      password-strength.ts   Refuses master passwords that are easy to guess
      clipboard.ts         Copies secrets and clears them later
    preferences/
      stored-choice.ts     The only code that uses browser storage
      theme.ts             Light or dark, by the time or by choice
  features/
    passwords/             Types, validation, service, components, icons
    credit-cards/          Types, validation, service, components
    import/                Reads password files from browsers
    health/                Weak, reused and old passwords
    notes/                 Types, service, components
    tags/                  Tags and the filter above the lists
    trash/                 Deleted passwords, cards and notes
  i18n/                    English, French and Arabic texts
  hooks/                   Connect the core to React
  tests/                   Unit and component tests
e2e/                       Browser tests on the production build
```

Each component has its styles in a `.module.css` file next to it. Styles made while the application runs
(such as styled-components) are blocked by the content security policy.

All changes to records go through `VaultManager.update()`, which checks the whole payload. The features
never touch encryption.
