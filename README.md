# @cocreate/events

A unified, isomorphic event system for programmatic JavaScript events and declarative browser HTML events. The shared core owns exact and Evaluate-expression subscriptions in one registry per JavaScript runtime. Browser entry points also provide the declarative DOM engine: bind DOM events, observers, and custom events through HTML attributes.

## Programmatic events

`@cocreate/events` exposes `on`, `once`, `off`, and `emit` as named exports and on its default export. Use `@cocreate/events/core` when only programmatic events are needed; it does not load declarative browser initialization. The package root resolves to the core on the server and to the core plus declarative functionality in browsers. `@cocreate/events/client` and `@cocreate/events/server` select those entry points directly.

```js
import events, { on, once, off, emit } from "@cocreate/events";
import coreEvents from "@cocreate/events/core";

on("db.object.update", listener);
once("db.object.update", oneTimeListener);
off("db.object.update", listener);
emit("db.object.update", payload);
await coreEvents.emit("db.object.update", { ...payload, await: true });
```

Event names are complete strings: `db`, `db.object`, and `db.object.update` are independent events. Dots are useful for naming conventions, but do not imply hierarchical matching. Names containing `$` are evaluated against the emitted event name and payload by CoCreate Evaluate. Listeners run asynchronously; set `payload.await` to `true` to await completion and select a reply matching the request UUID.

Every entry point in a runtime uses the same core module and registries. Separate windows, workers, and Node processes have separate registries; use Socket, Cluster, or IPC to communicate across those boundaries. Module routing and operation execution remain the responsibility of the relevant module. Declarative attributes, native DOM events, Actions, and Observer integration remain available through the browser entry point.

---

## Installation

```bash
npm install @cocreate/events
```

## Declarative events

A registered prefix identifies a declaration. Built-in prefixes include click, toggle, selected, hover, mouseover, mouseout, input, change, focus, blur, error, onload, observe, intersection, resize and localstorage.

| Syntax | Responsibility |
| --- | --- |
| `prefix` | Explicit initialization or object declaration |
| `prefix-*` | Configuration and initialization discovery |
| `prefix.knownTarget` | Operation and initialization discovery |
| `prefix.attribute` | HTML attribute operation |
| `prefix.$member` | JavaScript property assignment or method invocation |

The known operation discovery targets are class, src, href, value, hidden, disabled, checked, selected, aria-expanded, aria-hidden, aria-pressed, aria-current and save. Other operations are available once a declaration is initialized; the list is not an execution allowlist.

```html
<button click.class="active">Activate</button>
<button click-query="$document #panel" click.hidden="true,false">Toggle</button>
<button click="" click.$customMethod="true">Run</button>
<div id="panel">Panel</div>
```

### Operations

Ordinary dot operations write HTML attributes, including when a JavaScript property has the same name. Class and style have dedicated rotation handlers. HTML boolean attributes use presence or absence; ARIA attributes retain string values.

A leading dollar sign explicitly selects a JavaScript member. Existing functions are invoked; other members are assigned. Nested members such as `click.$style.color` are supported. Existing member names are resolved without case sensitivity. Use `$value` as an operation member to access component value handling when available.

```html
<button click-query="$document #preview" click.$textContent="Saved">Save</button>
<input input-query="$document #preview" input.$textContent="$value">
<span id="preview"></span>
```

Comma-separated values rotate against the current value. A bare prefix can also contain a JSON object of operations, whose values are evaluated in declaration order.

```html
<button click-query="$document #preview"
        click='{"class":"active","$textContent":"Saved"}'>Save</button>
```

### Event subscriptions

Use `event` to register custom prefixes. Multiple names can be comma-separated. Use `prefix-on` for persistent subscriptions and `prefix-once` for one-time subscriptions. Both accept comma-separated event names. Explicit subscriptions replace the built-in defaults; when both are present their event lists are combined, with once taking precedence for overlapping names.

```html
<div event="status" status-on="connect"
     status.$textContent="Connected"></div>
<div event="initialize" initialize-once="connect"
     initialize.class="ready"></div>
```

Ordinary subscriptions receive native DOM events and shared CoCreate events. Explicit DOM targeting uses the DOM subscription path. A persistent declaration may run twice if the application emits the same event through both channels. Shared payloads are forwarded to Evaluate.

### Event source and operation destination

| Option | Responsibility |
| --- | --- |
| `prefix-target` | DOM event source |
| `prefix-query` | Operation destination |
| `prefix-selector` | Observer matching criteria |
| `prefix-element` | Element argument or insertion content source |
| `prefix-value` | Explicit insertion content |

Without a query, operations apply to the declaration owner. Without a target, DOM events are received on the declaration owner. Targeted DOM subscriptions resolve the event source dynamically using delegated capture listeners.

```html
<input id="name">
<span input-target="$document #name" input.$textContent="$value"></span>
<div event="preview" preview-on="input" preview-target="$document #name"
     preview-query="$document #message" preview.$textContent="$value"></div>
<div id="message"></div>
```

Queries use CoCreate Utils `queryElements`. CSS selectors are relative to the declaration context; use `$document` for document-scoped destinations or event sources, and relational selectors such as `$parent`, `$next` and `$closest` for nearby elements. Observer `prefix-selector` remains a matching criterion, not a contextual query.

### Insertion

Use explicit JavaScript operation names for adjacent insertion. HTML and text insertion use prefix-value when present, otherwise the selected prefix-element value or event source value. A missing explicit element skips insertion.

```html
<button click-query="$document #output" click-element="$document #content"
        click.$insertAdjacentHTML="beforeend">Insert</button>
<button click-query="$document #output" click-element="$document #content"
        click.$insertAdjacentElement="beforeend">Move</button>
```

Positions are beforebegin, afterbegin, beforeend and afterend.

## Observers

Mutation observation retains prefix-selector as its matching condition. It is independent of the operation destination. The current mutation observer also accepts query as a fallback selector when selector is absent.

```html
<div observe-selector=".message" observe-types="addedNodes"
     observe-query="$document #status" observe.$textContent="New message"></div>
<div intersection-once="intersection" intersection-trigger="visible"
     intersection.class="visible"></div>
<div resize-query="$parent" resize.data-width="$width"></div>
```

Observer options include types, attribute-filter, root, root-margin, threshold and trigger. Intersection writes prefix-is-visible; resize writes prefix-if-value. Reverse target selection currently applies to native DOM subscriptions, not specialized observers.

## Timing, groups and Actions

| Option | Responsibility |
| --- | --- |
| `prefix-group` | Group declarations for activation and peer deactivation |
| `prefix-set-timeout` | Delay before execution in milliseconds |
| `prefix-set-interval` | Repeat execution in milliseconds |
| `prefix-prevent-default` | Prevent the native event default |
| `prefix-stop-propagation` | Stop native propagation |
| `prefix-stop-immediate-propagation` | Stop immediate native propagation |

Every registered prefix is available to CoCreate Actions. Runs dispatch prefixEnd on completion. Declarations are discovered on initialization and DOM mutations; removal or replacement cleans up their subscriptions.

```html
<button actions="click(#panel)" click="" click.hidden="true,false">Toggle</button>
```

For programmatic registration use events.init(prefix, eventNames).

## Rewrite validation

This branch implements the revised declaration grammar. Integrated browser, Evaluate, Utils, Actions, Observer and component regression validation is pending. In particular, verify reverse-target value resolution, payload expressions, one-time observer cleanup, asynchronous ordering and boolean attribute semantics before promotion.

--- 

## Announcements

All updates to this library are documented in our [CHANGELOG](https://github.com/CoCreateJS/events/blob/master/CHANGELOG.md) and [releases](https://github.com/CoCreateJS/events/releases). You may also subscribe to email for releases and breaking changes.

---

## Roadmap

Upcoming enhancements include:

* Development mode diagnostics for unrecognized and legacy attributes
* Typed value coercion for boolean properties
* Value source queries for assignments sourced from other elements
* Expanded observer configuration
* Devtools inspection of bindings attached to an element

If you are interested in the future direction of this project, please take a look at our open [issues](https://github.com/CoCreateJS/events/issues) and [pull requests](https://github.com/CoCreateJS/events/pulls). We would love to hear your feedback.

---

## How to Contribute

We encourage contribution to our libraries (you might even score some nifty swag), please see our [CONTRIBUTING](https://github.com/CoCreateJS/events/blob/master/CONTRIBUTING.md) guide for details.

We want this library to be community-driven, and CoCreate led. We need your help to realize this goal. To help make sure we are building the right things in the right order, we ask that you create [issues](https://github.com/CoCreateJS/events/issues) and [pull requests](https://github.com/CoCreateJS/events/pulls) or merely upvote or comment on existing issues or pull requests.

We appreciate your continued support, thank you!

---

## About

CoCreate-events is guided and supported by the CoCreate Developer Experience Team.

Please Email the Developer Experience Team [here](mailto:develop@CoCreateJS.com) in case of any queries.

CoCreate-events is maintained and funded by CoCreate. The names and logos for CoCreate are trademarks of CoCreate, LLC.

---

## License

This software is dual-licensed under the GNU Affero General Public License version 3 (AGPLv3) and a commercial license.

* **Open Source Use**: For open-source projects and non-commercial use, this software is available under the AGPLv3. The AGPLv3 allows you to freely use, modify, and distribute this software, provided that all modifications and derivative works are also licensed under the AGPLv3. For the full license text, see the [LICENSE file](https://github.com/CoCreateJS/events/blob/master/LICENSE).

* **Commercial Use**: For-profit companies and individuals intending to use this software for commercial purposes must obtain a commercial license. The commercial license is available when you sign up for an API key on our [website](https://CoCreateJS.com). This license permits proprietary use and modification of the software without the copyleft requirements of the AGPLv3. It is ideal for integrating this software into proprietary commercial products and applications.

If you have not purchased a commercial license and intend to use this software for commercial purposes, you are required to sign up for an API key on our website.
