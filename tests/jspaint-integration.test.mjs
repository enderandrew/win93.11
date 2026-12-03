import assert from "node:assert/strict"
import { test } from "node:test"
import { readFile } from "node:fs/promises"

const source = await readFile(new URL("../42/api/os/paintInvite.js", import.meta.url), "utf8")
const { routePaintInvite } = await import("data:text/javascript;base64," + Buffer.from(source).toString("base64"))
const token = "p_" + "a".repeat(32)
function fixture(value = token, options = {}) {
  const events = []
  const params = new URLSearchParams()
  if (value !== null) params.set("paint", value)
  const args = {
    params, exec: null, safeMode: false, chessInvite: null,
    os: {
      exec: command => { events.push(command); return Promise.resolve() },
      toast: message => events.push(message.label),
    },
    waitForBoot: async () => { events.push("boot") },
    consume: () => { events.push("consume"); params.delete("paint") },
    ...options,
  }
  return { args, events }
}
test("valid Paint invite is consumed and launched exactly once after boot", async () => {
  const { args, events } = fixture()
  assert.equal(await routePaintInvite(args), true)
  assert.equal(await routePaintInvite(args), false)
  assert.deepEqual(events, ["consume", "boot", "jspaint --join=" + token])
})
test("invalid credentials cannot inject commands", async () => {
  for (const value of [token + " --exec=js", token + "\n", token.toUpperCase(), "r_" + "a".repeat(64), token.slice(1)]) {
    const { args, events } = fixture(value)
    assert.equal(await routePaintInvite(args), false)
    assert.deepEqual(events, ["consume"])
  }
})
test("explicit exec, Chess960 and safe mode take precedence", async () => {
  for (const options of [{ exec: "notepad" }, { chessInvite: "ABC123" }, { safeMode: true }]) {
    const { args, events } = fixture(token, options)
    assert.equal(await routePaintInvite(args), false)
    assert.deepEqual(events, ["consume"])
  }
})
test("failed launch displays only a generic error", async () => {
  const { args, events } = fixture()
  args.os.exec = () => Promise.reject(new Error("failed"))
  assert.equal(await routePaintInvite(args), false)
  assert.deepEqual(events, ["consume", "boot", "Paint"])
})
