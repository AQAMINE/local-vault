import { describe, expect, test } from "vitest";
import { createEmptyPayload, validatePayload } from "../../core/vault/vault-schema";
import { parseCsv } from "../../features/import/csv";
import {
  type Answer,
  applyImport,
  type ImportPreview,
  type ImportRow,
  mainRows,
  planImport,
  readPasswordCsv,
  selectRows,
  toggleRow,
} from "../../features/import/password-import";
import { guessIcon } from "../../features/passwords/icons/guess-icon";
import { findIcon } from "../../features/passwords/icons/find-icons";
import { addPasswords } from "../../features/passwords/services/password.service";

describe("CSV", () => {
  test("reads quotes, commas, line breaks and empty fields", () => {
    expect(parseCsv('a,b\r\n"1,2","say ""hi""\nthere"\n\n,\nlast,')).toEqual([
      ["a", "b"],
      ["1,2", 'say "hi"\nthere'],
      ["", ""],
      ["last", ""],
    ]);
  });

  test("keeps a quote inside a field, and refuses one that never ends", () => {
    expect(parseCsv('pa"ss,x')).toEqual([['pa"ss', "x"]]);
    expect(parseCsv('a,"b\nc,d')).toBeNull();
  });
});

const CHROME = `name,url,username,password,note
github.com,https://github.com/login,amine,"p,a""ss",my note
,https://www.example.com/,me,secret,
mail.google.com,https://mail.google.com/,me,secret,
Phone app,android://abc@com.app/,me,secret,
No password,https://a.example/,me,,
github.com,https://github.com/login,amine,"p,a""ss",
`;

const read = (text: string, existing = createEmptyPayload().passwords) =>
  readPasswordCsv(text, existing) as ImportPreview;

const inputsOf = ({ rows }: ImportPreview) => rows.map(({ input }) => input);

describe("password file", () => {
  test("reads a file from Chrome", () => {
    const { duplicates, skipped } = read(CHROME);
    const inputs = inputsOf(read(CHROME));
    expect({ duplicates, skipped }).toEqual({ duplicates: 1, skipped: 1 });
    expect(inputs[1]).toEqual({
      title: "github.com",
      icon: "github",
      url: "https://github.com/login",
      username: "amine",
      password: 'p,a"ss',
      notes: "my note",
      tags: [],
    });
    expect(inputs.map(({ title, icon, url }) => [title, icon, url])).toEqual([
      ["example.com", "", "https://www.example.com/"],
      ["github.com", "github", "https://github.com/login"],
      ["mail.google.com", "gmail", "https://mail.google.com/"],
      ["Phone app", "", ""],
    ]);
    const payload = addPasswords(inputs)(createEmptyPayload());
    expect(validatePayload(payload)).toEqual(payload);
  });

  test("importing the same file again adds nothing", () => {
    const { passwords } = addPasswords(inputsOf(read(CHROME)))(createEmptyPayload());
    const { rows } = read(CHROME, passwords);
    expect(rows.map(({ status }) => status)).toEqual(Array(4).fill("same"));
    expect(mainRows(rows)).toEqual(rows);
  });

  test("reads the columns of Firefox and Safari", () => {
    const firefox = '"url","username","password","httpRealm"\n"https://a.example","me","x",""';
    const safari = "Title,URL,Username,Password,Notes,OTPAuth\nA,https://a.example/,me,x,,";
    expect(inputsOf(read(firefox))[0]).toMatchObject({ title: "a.example", password: "x" });
    expect(inputsOf(read(safari))[0]).toMatchObject({ title: "A", password: "x" });
  });

  test.each([
    "a,b;c",
    'say "hi"',
    '"',
    " space around ",
    "line\nbreak",
    "line\r\nbreak",
    "éàç ñ ß",
    "كلمة السر",
    "🔑🔑",
    "back\\slash'quote`",
    "=1+1",
    "\ttab",
    "00123",
  ])("keeps the password %j exactly", (password) => {
    const field = `"${password.replaceAll('"', '""')}"`;
    const text = `name,url,username,password,note\r\nA,https://a.example/,me,${field},\r\nB,https://b.example/,me,x,\r\n`;
    expect(inputsOf(read(text)).map((input) => input.password)).toEqual([password, "x"]);
  });

  test("a dangerous address never becomes a link", () => {
    const inputs = inputsOf(read("name,url,username,password\nx,javascript:alert(1),me,x"));
    expect(inputs[0]).toMatchObject({ url: "", title: "x" });
  });

  test.each(["", "hello", "date,amount\n1,2", 'name,url,username,password\n"a'])(
    "refuses another file: %j",
    (text) => expect(readPasswordCsv(text, [])).toBe("notPasswordFile"),
  );

  test("refuses more passwords than a vault can hold", () => {
    const rows = Array.from({ length: 10_001 }, (_, i) => `t,https://a.example/,u${i},x`);
    expect(readPasswordCsv(`name,url,username,password\n${rows.join("\n")}`, [])).toBe("tooMany");
  });
});

test.each([
  ["https://www.netflix.com/login", "netflix"],
  ["https://accounts.google.com/", "google"],
  ["https://twitter.com/", "x"],
  ["https://www.amazon.co.uk/", "shopping-cart"],
  ["https://github.example.com/", ""],
  ["http://localhost:3000/", ""],
  ["http://192.168.1.1/", ""],
  ["", ""],
])("guesses the icon of %s", (url, icon) => {
  expect(guessIcon(url)).toBe(icon);
  if (icon) expect(findIcon(icon)).toBeDefined();
});

describe("the same account", () => {
  const file = (...rows: string[]) => `name,url,username,password\n${rows.join("\n")}`;
  const vaultWith = (...rows: string[]) =>
    addPasswords(inputsOf(read(file(...rows))))(createEmptyPayload()).passwords;

  const importAll = (rows: readonly ImportRow[], answers: [ImportRow, Answer][]) =>
    applyImport(planImport(rows, new Map(answers)));

  test("is marked, and the answer decides what happens to the saved password", () => {
    const vault = vaultWith("Mine,https://a.example/login,Me@mail.example,old", "C,c.example,me,c");
    const { rows, duplicates } = read(
      file(
        "A,http://www.a.example/,me@mail.example ,changed",
        "A,https://a.example/,me@mail.example,old",
        "A,https://a.example/,me@mail.example,old",
        "B,https://b.example/,me@mail.example,x",
      ),
      vault,
    );
    expect(rows.map(({ input, status }) => [input.password, status])).toEqual([
      ["changed", "different"],
      ["x", "new"],
      ["old", "same"],
    ]);
    expect(duplicates).toBe(1);
    const [changed, fresh, same] = rows as [ImportRow, ImportRow, ImportRow];
    expect(changed.others[0]).toMatchObject({ source: "vault", entry: { password: "old" } });
    expect(mainRows(rows)).toEqual([changed, fresh]);
    expect(same.replaces).toBe(changed.replaces);

    const before = { ...createEmptyPayload(), passwords: vault };
    const passwordsAfter = (answers: [ImportRow, Answer][]) => {
      const after = importAll([fresh, changed], answers)(before);
      expect(validatePayload(after)).toEqual(after);
      return after.passwords.map(({ title, password, history }) => [
        title,
        password,
        history.length,
      ]);
    };
    const other = ["C", "c", 0];
    expect(passwordsAfter([])).toEqual([other, ["Mine", "old", 0], ["B", "x", 0]]);
    expect(passwordsAfter([[changed, "skip"]])).toEqual([other, ["Mine", "old", 0], ["B", "x", 0]]);
    expect(passwordsAfter([[changed, "keepBoth"]])).toEqual([
      other,
      ["Mine", "old", 0],
      ["A", "changed", 0],
      ["B", "x", 0],
    ]);
    // The same password again: replacing changes nothing, keeping both adds a copy.
    expect(importAll([same], [[same, "replace"]])(before).passwords[1]).toMatchObject({
      password: "old",
      history: [],
    });
    expect(importAll([same], [[same, "keepBoth"]])(before).passwords).toHaveLength(3);
    expect(passwordsAfter([[changed, "replace"]])).toEqual([
      other,
      ["Mine", "changed", 1],
      ["B", "x", 0],
    ]);
  });

  test("replaces the last changed one if the vault has it twice", () => {
    const [first, second] = vaultWith("A,a.example,me,1", "A,b.example,me,2");
    const vault = [
      { ...first!, passwordChangedAt: "2026-01-01T00:00:00.000Z" },
      { ...second!, url: "https://a.example/", passwordChangedAt: "2026-02-01T00:00:00.000Z" },
    ];
    const { rows } = read(file("A,a.example,me,3", "A,a.example,me,4"), vault);
    const [three, four] = rows as [ImportRow, ImportRow];
    expect(three.replaces).toBe(second!.id);
    expect(selectRows([], rows)).toEqual([three]);
    const change = importAll(rows, [
      [three, "replace"],
      [four, "replace"],
    ]);
    const [, changed] = change({ ...createEmptyPayload(), passwords: vault }).passwords;
    expect(changed!.password).toBe("4");
    expect(changed!.history.map(({ password }) => password)).toEqual(["3", "2"]);
  });

  test("twice in the file, one is selected first and both can be", () => {
    const { rows } = read(
      file(
        "Z,https://z.example/,me,1",
        "A,https://a.example/,me,2",
        "Z,https://www.z.example/,me,3",
      ),
    );
    expect(rows.map(({ input, status }) => [input.password, status])).toEqual([
      ["1", "choice"],
      ["3", "choice"],
      ["2", "new"],
    ]);
    const [one, three, two] = rows as [ImportRow, ImportRow, ImportRow];
    expect(one.others).toMatchObject([{ source: "file", entry: { password: "3" } }]);
    expect(selectRows([], rows)).toEqual([one, two]);
    expect(toggleRow([one, two], three)).toEqual([one, two, three]);
    expect(importAll([three, one], [])(createEmptyPayload()).passwords).toHaveLength(2);
  });

  test("other usernames, ports and apps are other accounts", () => {
    const { rows } = read(
      file(
        "A,https://a.example/,me,1",
        "A,https://a.example/,you,2",
        "A,https://a.example:8443/,me,3",
        "Router,http://192.168.1.1/,,4",
        "Router,http://192.168.1.1/,,5",
        "App one,android://x@one/,me,6",
        "App two,android://x@two/,me,7",
      ),
    );
    expect(rows.map(({ status }) => status)).toEqual(Array(7).fill("new"));
  });
});
