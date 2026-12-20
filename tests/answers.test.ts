import { expect, test } from "bun:test";

import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

import answersExtension from "../extensions/answers.ts";

type Command = Parameters<ExtensionAPI["registerCommand"]>[1];
type Context = Parameters<Command["handler"]>[1];

const assistant = (...content: object[]) => ({
  type: "message",
  message: { role: "assistant", content },
});
const text = (value: string) => ({ type: "text", text: value });

async function run(branch: object[]) {
  let command: Command | undefined;
  let editor: string | undefined;
  const notifications: string[] = [];
  // Partial test double: the extension only uses registerCommand.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  answersExtension({
    registerCommand: (_name: string, registered: Command) => {
      command = registered;
    },
  } as unknown as ExtensionAPI);
  if (!command) throw new Error("answers command was not registered");
  // Partial test double: the handler only uses getBranch and these UI methods.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  await command.handler("", {
    sessionManager: { getBranch: () => branch },
    ui: {
      setEditorText: (value: string) => {
        editor = value;
      },
      notify: (value: string) => {
        notifications.push(value);
      },
    },
  } as unknown as Context);
  return { editor, notifications };
}

test("finds questions before tool calls and subagent follow-ups", async () => {
  const result = await run([
    assistant(text("❓ **Q2** - First?\n❓ Q5 - Second?")),
    assistant({ type: "toolCall", name: "Agent", id: "agent-1", arguments: {} }),
    {
      type: "message",
      message: { role: "toolResult", content: [text("❓ Q99 - Ignore tool output")] },
    },
    { type: "custom", data: {} },
    assistant(text("The subagent finished.")),
  ]);
  expect(result.editor).toBe("Q2. 1\nQ5. 1");
  expect(result.notifications).toEqual([]);
});

test("uses only the newest assistant response containing questions", async () => {
  const result = await run([
    assistant(text("❓ Q1 - Older?")),
    assistant(text("❓ Q3 - Newer?"), { type: "toolCall", name: "Agent" }),
  ]);
  expect(result.editor).toBe("Q3. 1");
});

test("warns without changing the editor when no questions exist", async () => {
  const result = await run([assistant(text("No questions here."))]);
  expect(result.editor).toBeUndefined();
  expect(result.notifications[0]).toMatch(/No matching/u);
});

test("warns when there is no assistant response", async () => {
  const result = await run([]);
  expect(result.editor).toBeUndefined();
  expect(result.notifications).toEqual(["No previous assistant response found."]);
});
