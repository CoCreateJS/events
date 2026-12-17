/********************************************************************************
 * Copyright (C) 2023 CoCreate and Contributors.
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 ********************************************************************************/

import { evaluateAsync } from "@cocreate/evaluate";
import { queryElements, resolveProperty } from "@cocreate/utils";
import actions from "@cocreate/actions";
import observer from "@cocreate/observer";
import "@cocreate/element-prototype";
import { getAttribute } from "@cocreate/element-prototype/src/getAttribute.js";
import events, { on, once, off, emit } from "./core.js";
import { createEngine } from "./client-engine.js";

export { on, once, off, emit };
export { createEngine };

const knownTargets = [
        "class", "src", "href", "value", "hidden", "disabled", "checked",
        "selected", "aria-expanded", "aria-hidden", "aria-pressed",
        "aria-current", "save"
    ];

const engine = createEngine(document, {
    knownTargets,
    evaluateAsync,
    queryElements,
    resolveProperty,
    getAttribute,
    actions,
    observer,
    getEditorDetails(element) {
        const editorElement = element.closest?.("[editor], [contenteditable]") || element;
        return globalThis.CoCreate?.editor?.getStoredEditorDetails?.(editorElement);
    }
});

const CoCreateEvents = {
    elements: engine.elements,
    knownTargets,
    init(prefix, events) {
        if (prefix) return this.initPrefix(prefix, events);
        for (const element of document.querySelectorAll("*")) engine.init(element);
    },
    initPrefix(prefix, events) {
        return engine.initPrefix(prefix, events);
    },
    initElements(elements, prefix, events = []) {
        return engine.initElements(elements, prefix, events);
    },
    _initObserver(element, prefix) {
        return engine.init(element, prefix);
    },
    _initResizeObserver(element, prefix) {
        return engine.init(element, prefix);
    },
    _initIntersectionObserver(element, prefix) {
        return engine.init(element, prefix);
    },
    __updateElements(rootElement, prefix, events, params) {
        return engine.__updateElements(rootElement, prefix, events, params);
    },
    setValue(rootElement, sourceElement, targetElement, prefix, events) {
        return engine.setValue(rootElement, sourceElement, targetElement, prefix, events);
    },
    __getNextValue(values, value, deactivate) {
        if (deactivate) return "";
        const index = values.indexOf(value);
        return index === -1 ? values[0] : values[(index + 1) % values.length];
    },
    disconnect() {
        engine.disconnect();
    }
};

Object.assign(CoCreateEvents, events);
if (typeof globalThis !== "undefined") {
    globalThis.CoCreate = globalThis.CoCreate || {};
    Object.assign(globalThis.CoCreate, { on, once, off, emit });
}

export default CoCreateEvents;

/** @name event-name @kind attribute @environment client */
/** @name style @kind attribute @environment client */
/** @name type @kind attribute @environment client */
