import { evaluateAsync } from "@cocreate/evaluate";

// One registry pair per loaded copy of this package in each JS runtime.
const exact = new Map();
const expressions = new Map();

const registryFor = event => event.includes("$") ? expressions : exact;

function register(event, listener, once = false) {
    if (typeof event !== "string") throw new TypeError("Event name must be a string.");
    if (typeof listener !== "function") throw new TypeError("Event listener must be a function.");
    const registry = registryFor(event);
    const listeners = registry.get(event) || [];
    listeners.push({ listener, once });
    registry.set(event, listeners);
    return api;
}

export const on = (event, listener) => register(event, listener);
export const once = (event, listener) => register(event, listener, true);

export function off(event, listener) {
    if (typeof event !== "string") return api;
    const registry = registryFor(event);
    const listeners = registry.get(event);
    if (!listeners) return api;
    const remaining = listeners.filter(entry => entry.listener !== listener);
    if (remaining.length) registry.set(event, remaining);
    else registry.delete(event);
    return api;
}

function take(registry, event) {
    const listeners = registry.get(event) || [];
    const persistent = listeners.filter(entry => !entry.once);
    if (persistent.length) registry.set(event, persistent);
    else registry.delete(event);
    return listeners;
}

async function dispatch(event, payload) {
    const calls = take(exact, event).map(({ listener }) =>
        Promise.resolve().then(() => listener.call(api, payload)));
    const expressionsToCheck = [...expressions.keys()];
    for (const expression of expressionsToCheck) {
        const node = new Proxy(Object(event), {
            get(target, key) {
                const value = target[key];
                return typeof value === "function" ? value.bind(event) : value;
            }
        });
        const match = await evaluateAsync({ executeAST: expression, node, payload });
        if (match === true || match === event) {
            calls.push(...take(expressions, expression).map(({ listener }) =>
                Promise.resolve().then(() => listener.call(api, payload))));
        }
    }
    const replies = await Promise.all(calls);
    const requestUUID = payload?.uuid;
    if (typeof requestUUID !== "string" || requestUUID.length === 0) return payload;
    return replies.find(reply =>
        typeof reply?.uuid === "string" && reply.uuid === requestUUID) || payload;
}

export function emit(event, payload) {
    if (typeof event !== "string") throw new TypeError("Event name must be a string.");
    const hadListeners = (exact.get(event)?.length || 0) > 0;
    const task = dispatch(event, payload);
    if (payload?.await === true) return task;
    task.catch(error => {
        try {
            if (typeof globalThis.reportError === "function") globalThis.reportError(error);
            else if (typeof globalThis.CoCreate?.onEventError === "function")
                globalThis.CoCreate.onEventError(error, event, payload);
            else console.error("[@cocreate/events] Listener dispatch failed:", error);
        } catch (reportingError) {
            console.error("[@cocreate/events] Error handler failed:", reportingError);
        }
    });
    return hadListeners;
}

const api = { on, once, off, emit };
export default api;
