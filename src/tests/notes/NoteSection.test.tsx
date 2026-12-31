import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, expect, test, vi } from "vitest";
import { createEmptyPayload, validatePayload } from "../../core/vault/vault-schema";
import { NoteSection } from "../../features/notes/components/NoteSection";
import { addNote, editNote, findNotes } from "../../features/notes/services/note.service";

const onCopy = vi.fn();
const onNotify = vi.fn();
const onEditingChange = vi.fn();
beforeEach(() => vi.clearAllMocks());

const SECRET = "WPA: router-code\n  second line ";
const wifi = addNote({ title: " Home Wi-Fi ", content: SECRET, color: "", tags: ["Family"] })(
  createEmptyPayload(),
);

function Harness({ initial = wifi }) {
  const [payload, setPayload] = useState(initial);
  return (
    <NoteSection
      records={payload.secureNotes}
      knownTags={["Family"]}
      onChange={(change) => {
        setPayload((current) => validatePayload(change(current)));
        return true;
      }}
      onCopy={onCopy}
      onNotify={onNotify}
      onEditingChange={onEditingChange}
    />
  );
}

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const type = (label: string, value: string) =>
  fireEvent.input(screen.getByLabelText(label), { target: { value } });

test("the text stays hidden until it is shown, and is copied exactly", () => {
  render(<Harness />);
  expect(document.body.innerHTML).not.toContain("router-code");
  click("Copy text");
  expect(onCopy).toHaveBeenCalledWith(SECRET, "Text");
  click("Show text");
  expect(document.body.textContent).toContain("router-code");
});

test("adds a note with tags, and asks for the missing fields", () => {
  render(<Harness initial={createEmptyPayload()} />);
  click("Add note");
  expect(onEditingChange).toHaveBeenLastCalledWith(true);
  click("Add");
  expect(screen.getByText("Enter a title.")).toBeDefined();
  expect(screen.getByText("Enter some text.")).toBeDefined();

  type("Title", "Licence");
  type("Secret text", "ABC-123");
  click("Add tag Work");
  type("Add a tag", "family");
  fireEvent.keyDown(screen.getByLabelText("Add a tag"), { key: "Enter" });
  type("Add a tag", "not confirmed");
  click("Add");
  const item = screen.getByRole("listitem", { name: "Licence" });
  // The known spelling wins, and a tag without Enter is not lost.
  for (const tag of ["Work", "Family", "not confirmed"]) expect(item.textContent).toContain(tag);
  expect(onNotify).toHaveBeenLastCalledWith("success", "Note added. Save the vault to keep it.");
});

test("edits, filters by tag and moves to the trash", () => {
  render(<Harness initial={addNote({ title: "Other", content: "x", color: "", tags: [] })(wifi)} />);
  click("Family");
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  click("Edit");
  click("Remove tag Family");
  click("Apply changes");
  // The tag is gone, so its filter is too.
  expect(screen.queryByRole("button", { name: "Family" })).toBeNull();
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  fireEvent.click(screen.getAllByRole("button", { name: "Delete" })[0]!);
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
});

test("the search never looks at the secret text", () => {
  const find = (query: string) => findNotes(wifi.secureNotes, query, "all");
  expect(find("wi-fi")).toHaveLength(1);
  expect(find("family")).toHaveLength(1);
  expect(find("router")).toHaveLength(0);
});

test("editing keeps the id and the creation date", () => {
  const [before] = wifi.secureNotes;
  const [after] = editNote(before!.id, { title: "New", content: "y", color: "", tags: [] })(wifi).secureNotes;
  expect(after).toMatchObject({ id: before!.id, createdAt: before!.createdAt, title: "New" });
});

test("changes the color of a note, and removes it, without a camera button", () => {
  render(<Harness />);
  const color = () => screen.getByRole("listitem").style.getPropertyValue("--note-color");
  expect(color()).toBe("");
  click("Edit");
  expect(screen.queryByRole("button", { name: /camera/ })).toBeNull();
  click("Gold");
  click("Apply changes");
  expect(color()).toBe("#c9a24a");
  click("Edit");
  click("No color");
  click("Apply changes");
  expect(color()).toBe("");
});
