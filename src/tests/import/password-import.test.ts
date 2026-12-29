import { describe, expect, test } from "vitest";
import { createEmptyPayload, validatePayload } from "../../core/vault/vault-schema";
import { parseCsv } from "../../features/import/csv";
import { type ImportPreview, readPasswordCsv } from "../../features/import/password-import";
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

describe("password file", () => {
  test("reads a file from Chrome", () => {
    const { inputs, duplicates, skipped } = read(CHROME);
    expect({ duplicates, skipped }).toEqual({ duplicates: 1, skipped: 1 });
    expect(inputs[0]).toEqual({
      title: "github.com",
      icon: "github",
      url: "https://github.com/login",
      username: "amine",
      password: 'p,a"ss',
      notes: "my note",
      tags: [],
    });
    expect(inputs.map(({ title, icon, url }) => [title, icon, url]).slice(1)).toEqual([
      ["example.com", "", "https://www.example.com/"],
      ["mail.google.com", "gmail", "https://mail.google.com/"],
      ["Phone app", "", ""],
    ]);
    const payload = addPasswords(inputs)(createEmptyPayload());
    expect(validatePayload(payload)).toEqual(payload);
  });

  test("importing the same file again adds nothing", () => {
    const { passwords } = addPasswords(read(CHROME).inputs)(createEmptyPayload());
    expect(read(CHROME, passwords)).toMatchObject({ inputs: [], duplicates: 5 });
  });

  test("reads the columns of Firefox and Safari", () => {
    const firefox = '"url","username","password","httpRealm"\n"https://a.example","me","x",""';
    const safari = "Title,URL,Username,Password,Notes,OTPAuth\nA,https://a.example/,me,x,,";
    expect(read(firefox).inputs[0]).toMatchObject({ title: "a.example", password: "x" });
    expect(read(safari).inputs[0]).toMatchObject({ title: "A", password: "x" });
  });

  test("a dangerous address never becomes a link", () => {
    const { inputs } = read("name,url,username,password\nx,javascript:alert(1),me,x");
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
