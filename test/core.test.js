import test from "node:test";
import assert from "node:assert/strict";
import core, { on, once, off, emit } from "../src/core.js";
import server, * as serverEvents from "../src/server.js";

test("core and server entry points expose the same functions and default registry", () => {
    assert.equal(core, server);
    assert.equal(core, serverEvents.default);
    assert.equal(on, serverEvents.on);
    assert.equal(once, serverEvents.once);
    assert.equal(off, serverEvents.off);
    assert.equal(emit, serverEvents.emit);
});

test("dotted names are independent and one-time listeners are removed before reentry", async () => {
    const seen = [];
    const handler = value => seen.push(value);
    on("test.events", handler);
    once("test.events.update", value => {
        seen.push(value);
        emit("test.events.update", "nested");
    });
    await emit("test.events.update", { await: true });
    await emit("test.events", "exact");
    off("test.events", handler);
    assert.deepEqual(seen, [{ await: true }, "exact"]);
});

test("awaited dispatch resolves a UUID-correlated listener result", async () => {
    const handler = payload => ({ uuid: payload.uuid, result: "ok" });
    on("test.response", handler);
    const result = await emit("test.response", { uuid: "request-1", await: true });
    off("test.response", handler);
    assert.deepEqual(result, { uuid: "request-1", result: "ok" });
});
