/*! Local case tools. robot3 1.4.0, jsdiff 9.0.0 and idb-keyval 6.3.0. See LICENSE.* in this directory. */
var caseTools = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // ../round/entry.mjs
  var entry_exports = {};
  __export(entry_exports, {
    acceptCriteria: () => acceptCriteria,
    activePreferences: () => activePreferences,
    campOrder: () => campOrder,
    downloadCalendar: () => downloadCalendar,
    downloadSubtitles: () => downloadSubtitles,
    loadCottage: () => loadCottage,
    preferredName: () => preferredName,
    reviewSignals: () => reviewSignals,
    saveCottage: () => saveCottage,
    subtitleReview: () => subtitleReview
  });

  // Mosslume/docs/camp/robot3.mjs
  function valueEnumerable(value) {
    return { enumerable: true, value };
  }
  function valueEnumerableWritable(value) {
    return { enumerable: true, writable: true, value };
  }
  var d = {};
  var truthy = () => true;
  var empty = () => ({});
  var identity = (a) => a;
  var callBoth = (par, fn, self, args) => par.apply(self, args) && fn.apply(self, args);
  var callForward = (par, fn, self, [a, b]) => fn.call(self, par.call(self, a, b), b);
  var create = (a, b) => Object.freeze(Object.create(a, b));
  function stack(fns, def, caller) {
    return fns.reduce((par, fn) => {
      return function(...args) {
        return caller(par, fn, this, args);
      };
    }, def);
  }
  function fnType(fn) {
    return create(this, { fn: valueEnumerable(fn) });
  }
  var reduceType = {};
  var reduce = fnType.bind(reduceType);
  var guardType = {};
  var guard = fnType.bind(guardType);
  function filter(Type, arr) {
    return arr.filter((value) => Type.isPrototypeOf(value));
  }
  function makeTransition(from, to, ...args) {
    let guards = stack(filter(guardType, args).map((t) => t.fn), truthy, callBoth);
    let reducers = stack(filter(reduceType, args).map((t) => t.fn), identity, callForward);
    return create(this, {
      from: valueEnumerable(from),
      to: valueEnumerable(to),
      guards: valueEnumerable(guards),
      reducers: valueEnumerable(reducers)
    });
  }
  var transitionType = {};
  var immediateType = {};
  var transition = makeTransition.bind(transitionType);
  var immediate = makeTransition.bind(immediateType, null);
  function enterImmediate(machine2, service2, event) {
    return transitionTo(service2, machine2, event, this.immediates) || machine2;
  }
  function enterState(machine2, service2, event, from) {
    if (from !== machine2.current)
      service2.context = this.reducers.call(service2, service2.context, event);
    return this.immediates ? enterImmediate.call(this, machine2, service2, event) : machine2;
  }
  function transitionsToMap(transitions) {
    let m = /* @__PURE__ */ new Map();
    for (let t of transitions) {
      if (!m.has(t.from)) m.set(t.from, []);
      m.get(t.from).push(t);
    }
    return m;
  }
  var stateType = { enter: identity };
  function state(...args) {
    let transitions = filter(transitionType, args);
    let immediates = filter(immediateType, args);
    let reducers = filter(reduceType, args);
    let desc = {
      final: valueEnumerable(!transitions.length && !immediates.length),
      transitions: valueEnumerable(transitionsToMap(transitions))
    };
    if (immediates.length) {
      desc.immediates = valueEnumerable(immediates);
      desc.enter = valueEnumerable(enterImmediate);
    }
    if (reducers.length) {
      desc.reducers = valueEnumerable(stack(reducers.map((t) => t.fn), identity, callForward));
      desc.enter = valueEnumerable(enterState);
    }
    return create(stateType, desc);
  }
  var machine = {
    get state() {
      return {
        name: this.current,
        value: this.states[this.current]
      };
    }
  };
  function createMachine(current, states, contextFn = empty) {
    if (typeof current !== "string") {
      contextFn = states || empty;
      states = current;
      current = Object.keys(states)[0];
    }
    if (d._create) d._create(current, states);
    return create(machine, {
      context: valueEnumerable(contextFn),
      current: valueEnumerable(current),
      states: valueEnumerable(states)
    });
  }
  function transitionTo(service2, machine2, fromEvent, candidates) {
    let { context } = service2;
    for (let { to, guards, reducers } of candidates) {
      if (guards(context, fromEvent)) {
        service2.context = reducers.call(service2, context, fromEvent);
        let original = machine2.original || machine2;
        let newMachine = create(original, {
          current: valueEnumerable(to),
          original: { value: original }
        });
        if (d._onEnter) d._onEnter(machine2, to, service2.context, context, fromEvent);
        let state2 = newMachine.state.value;
        service2.machine = newMachine;
        let ret = state2.enter(newMachine, service2, fromEvent, machine2.current);
        service2.onChange(service2);
        return ret;
      }
    }
  }
  function send(service2, event) {
    let eventName = event.type || event;
    let { machine: machine2 } = service2;
    let { value: state2, name: currentStateName } = machine2.state;
    if (state2.transitions.has(eventName)) {
      return transitionTo(service2, machine2, event, state2.transitions.get(eventName)) || machine2;
    } else {
      if (d._send) d._send(eventName, currentStateName);
    }
    return machine2;
  }
  var service = {
    send(event) {
      send(this, event);
    }
  };
  function interpret(machine2, onChange, initialContext, event) {
    let s = Object.create(service, {
      machine: valueEnumerableWritable(machine2),
      context: valueEnumerableWritable(machine2.context(initialContext, event)),
      onChange: valueEnumerable(onChange)
    });
    s.send = s.send.bind(s);
    s.machine = s.machine.state.value.enter(s.machine, s, event);
    return s;
  }

  // Mosslume/docs/camp/campWork.mjs
  var recipe = { flour: 2, quantity: 6 };
  var initial = () => ({
    mode: "move",
    flour: 80,
    stock: 7,
    crafted: 0,
    inTransit: 0,
    delivered: 0
  });
  var isCraft = (c) => c.mode === "craft";
  var cost = recipe.flour * recipe.quantity;
  var work = createMachine({
    plan: state(
      transition(
        "choose",
        "plan",
        guard((_, e) => ["move", "craft"].includes(e.value)),
        reduce((c, e) => ({ ...c, mode: e.value }))
      ),
      transition("assign", "working", guard((c) => isCraft(c) && c.flour >= cost)),
      transition(
        "assign",
        "carrying",
        guard((c) => !isCraft(c) && c.stock >= recipe.quantity),
        reduce((c) => ({ ...c, stock: c.stock - recipe.quantity, inTransit: recipe.quantity }))
      )
    ),
    working: state(
      transition("talk", "talking"),
      transition(
        "handoff",
        "carrying",
        guard((c) => c.flour >= cost && !c.crafted),
        // The worker deposits the new bread, then the helper picks up only this batch.
        reduce((c) => ({ ...c, flour: c.flour - cost, crafted: recipe.quantity, inTransit: recipe.quantity }))
      )
    ),
    talking: state(transition("close", "working")),
    carrying: state(
      transition(
        "deliver",
        "done",
        guard((c) => c.inTransit === recipe.quantity && !c.delivered),
        reduce((c) => ({ ...c, delivered: c.inTransit, inTransit: 0 }))
      )
    ),
    done: state(transition("reload", "checked")),
    checked: state()
  }, initial);
  function campOrder() {
    let service2 = interpret(work, () => {
    });
    const read = () => ({ ...service2.context, phase: service2.machine.current });
    return { read, send(type, value) {
      if (type === "reload" && service2.machine.current === "done") {
        const snapshot = JSON.parse(JSON.stringify(service2.context));
        service2 = interpret(createMachine("done", work.states, () => snapshot), () => {
        });
      }
      service2.send({ type, value });
      return read();
    } };
  }

  // Mosslume/docs/cottage/node_modules/idb-keyval/dist/index.js
  function promisifyRequest(request) {
    return new Promise((resolve, reject) => {
      request.oncomplete = request.onsuccess = () => resolve(request.result);
      request.onabort = request.onerror = () => reject(request.error);
    });
  }
  function createStore(dbName, storeName) {
    let dbp;
    const getDB = () => {
      if (dbp)
        return dbp;
      const request = indexedDB.open(dbName);
      request.onupgradeneeded = () => request.result.createObjectStore(storeName);
      dbp = promisifyRequest(request);
      dbp.then((db) => {
        db.onclose = () => dbp = void 0;
      }, () => {
        dbp = void 0;
      });
      return dbp;
    };
    return (txMode, callback) => getDB().then((db) => callback(db.transaction(storeName, txMode).objectStore(storeName)));
  }
  var defaultGetStoreFunc;
  function defaultGetStore() {
    if (!defaultGetStoreFunc) {
      defaultGetStoreFunc = createStore("keyval-store", "keyval");
    }
    return defaultGetStoreFunc;
  }
  function get(key, customStore = defaultGetStore()) {
    return customStore("readonly", (store2) => promisifyRequest(store2.get(key)));
  }
  function set(key, value, customStore = defaultGetStore()) {
    return customStore("readwrite", (store2) => {
      store2.put(value, key);
      return promisifyRequest(store2.transaction);
    });
  }

  // Mosslume/docs/cottage/checkpoint.mjs
  var slot = "first-cottage";
  var store;
  function localStore() {
    return store ??= createStore("mosslume-portfolio", "checkpoints");
  }
  function checkpoint(data) {
    if (!data || data.version !== 1 || !Number.isInteger(data.build) || data.build < 0 || data.build > 65) return null;
    const { cut, mined, opened, build, inside } = data;
    if (![cut, mined, opened, inside].every((v) => typeof v === "boolean")) return null;
    if (!cut && !mined || opened && !(cut && mined) || build && !opened || inside && build !== 65) return null;
    return Object.freeze({ version: 1, cut, mined, opened, build, inside });
  }
  async function saveCottage(data) {
    const value = checkpoint(data);
    if (!value) throw new RangeError("Invalid island checkpoint");
    await set(slot, value, localStore());
    return value;
  }
  async function loadCottage() {
    return checkpoint(await get(slot, localStore()));
  }

  // MioBot/shared/preferred-name.mjs
  var form = /^(?:(?:以后|今后)(?:请)?(?:你)?叫我|(?:我的)?(?:昵称|称呼)(?:是|改为|改成|为|[:：]))\s*([\p{L}\p{N}][\p{L}\p{M}\p{N}_·-]{0,23}(?: [A-Za-z][A-Za-z'-]{0,22}){0,2})[。！!]?$/u;
  function preferredName(text) {
    const name = typeof text === "string" && form.exec(text.trim())?.[1];
    return name && [...name].length <= 24 && !/提醒|叫醒|起床|开会|闹钟|不要|以后|但是|或者|并且|每天|明天|后天/.test(name) ? name : null;
  }
  function activePreferences(rows, assistantId) {
    const names = /* @__PURE__ */ new Set();
    let winner;
    for (const row of rows) {
      if (!preferredName(row.memory.content)) continue;
      names.add(row);
      const local = row.memory.assistantId === assistantId;
      if (!winner || local && !winner.local || local === winner.local && row.at > winner.row.at) {
        winner = { row, local };
      }
    }
    if (!winner) return rows;
    return rows.filter((row) => row === winner.row || !names.has(row));
  }

  // MioBot/shared/calendar-file.mjs
  var encoder = new TextEncoder();
  function fold(line) {
    let bytes = 0, result = "";
    for (const character of line) {
      const size = encoder.encode(character).length;
      if (bytes + size > 75) {
        result += "\r\n ";
        bytes = 1;
      }
      result += character;
      bytes += size;
    }
    return result;
  }
  var stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  function calendarFile(task, now = Date.now()) {
    const due = Date.parse(task?.dueAt);
    const title = String(task?.title || "").trim().replace(/[\x00-\x1f\x7f]+/g, " ");
    if (task?.status !== "pending" || !title || !task.id || !Number.isFinite(due) || !/(?:Z|[+-]\d\d:\d\d)$/i.test(task.dueAt) || Math.floor(due / 1e3) <= Math.floor(now / 1e3) || new Date(due).getUTCFullYear() > 9999) return "";
    const text = title.replace(/[\\;,]/g, "\\$&");
    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//MioBot//Reminder//ZH",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      "UID:" + encodeURIComponent(task.id) + "@miobot.local",
      "DTSTAMP:" + stamp(now),
      "DTSTART:" + stamp(due),
      "DURATION:PT5M",
      "SUMMARY:" + text,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "TRIGGER:PT0S",
      "DESCRIPTION:" + text,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR",
      ""
    ].map(fold).join("\r\n");
  }
  function downloadCalendar(task) {
    const content = calendarFile(task);
    if (!content) return false;
    const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.download = "MioBot.ics";
    a.href = url;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3e4);
    return true;
  }

  // AIPM-Workbench/node_modules/diff/libesm/diff/base.js
  var Diff = class {
    diff(oldStr, newStr, options = {}) {
      let callback;
      if (typeof options === "function") {
        callback = options;
        options = {};
      } else if ("callback" in options) {
        callback = options.callback;
      }
      const oldString = this.castInput(oldStr, options);
      const newString = this.castInput(newStr, options);
      const oldTokens = this.removeEmpty(this.tokenize(oldString, options));
      const newTokens = this.removeEmpty(this.tokenize(newString, options));
      return this.diffWithOptionsObj(oldTokens, newTokens, options, callback);
    }
    diffWithOptionsObj(oldTokens, newTokens, options, callback) {
      var _a;
      const done = (value) => {
        value = this.postProcess(value, options);
        if (callback) {
          setTimeout(function() {
            callback(value);
          }, 0);
          return void 0;
        } else {
          return value;
        }
      };
      const newLen = newTokens.length, oldLen = oldTokens.length;
      let editLength = 1;
      let maxEditLength = newLen + oldLen;
      if (options.maxEditLength != null) {
        maxEditLength = Math.min(maxEditLength, options.maxEditLength);
      }
      const maxExecutionTime = (_a = options.timeout) !== null && _a !== void 0 ? _a : Infinity;
      const abortAfterTimestamp = Date.now() + maxExecutionTime;
      const bestPath = [{ oldPos: -1, lastComponent: void 0 }];
      let newPos = this.extractCommon(bestPath[0], newTokens, oldTokens, 0, options);
      if (bestPath[0].oldPos + 1 >= oldLen && newPos + 1 >= newLen) {
        return done(this.buildValues(bestPath[0].lastComponent, newTokens, oldTokens));
      }
      let minDiagonalToConsider = -Infinity, maxDiagonalToConsider = Infinity;
      const execEditLength = () => {
        for (let diagonalPath = Math.max(minDiagonalToConsider, -editLength); diagonalPath <= Math.min(maxDiagonalToConsider, editLength); diagonalPath += 2) {
          let basePath;
          const removePath = bestPath[diagonalPath - 1], addPath = bestPath[diagonalPath + 1];
          if (removePath) {
            bestPath[diagonalPath - 1] = void 0;
          }
          let canAdd = false;
          if (addPath) {
            const addPathNewPos = addPath.oldPos - diagonalPath;
            canAdd = addPath && 0 <= addPathNewPos && addPathNewPos < newLen;
          }
          const canRemove = removePath && removePath.oldPos + 1 < oldLen;
          if (!canAdd && !canRemove) {
            bestPath[diagonalPath] = void 0;
            continue;
          }
          if (!canRemove || canAdd && removePath.oldPos < addPath.oldPos) {
            basePath = this.addToPath(addPath, true, false, 0, options);
          } else {
            basePath = this.addToPath(removePath, false, true, 1, options);
          }
          newPos = this.extractCommon(basePath, newTokens, oldTokens, diagonalPath, options);
          if (basePath.oldPos + 1 >= oldLen && newPos + 1 >= newLen) {
            return done(this.buildValues(basePath.lastComponent, newTokens, oldTokens)) || true;
          } else {
            bestPath[diagonalPath] = basePath;
            if (basePath.oldPos + 1 >= oldLen) {
              maxDiagonalToConsider = Math.min(maxDiagonalToConsider, diagonalPath - 1);
            }
            if (newPos + 1 >= newLen) {
              minDiagonalToConsider = Math.max(minDiagonalToConsider, diagonalPath + 1);
            }
          }
        }
        editLength++;
      };
      if (callback) {
        (function exec() {
          setTimeout(function() {
            if (editLength > maxEditLength || Date.now() > abortAfterTimestamp) {
              return callback(void 0);
            }
            if (!execEditLength()) {
              exec();
            }
          }, 0);
        })();
      } else {
        while (editLength <= maxEditLength && Date.now() <= abortAfterTimestamp) {
          const ret = execEditLength();
          if (ret) {
            return ret;
          }
        }
      }
    }
    addToPath(path, added, removed, oldPosInc, options) {
      const last = path.lastComponent;
      if (last && !options.oneChangePerToken && last.added === added && last.removed === removed) {
        return {
          oldPos: path.oldPos + oldPosInc,
          lastComponent: { count: last.count + 1, added, removed, previousComponent: last.previousComponent }
        };
      } else {
        return {
          oldPos: path.oldPos + oldPosInc,
          lastComponent: { count: 1, added, removed, previousComponent: last }
        };
      }
    }
    extractCommon(basePath, newTokens, oldTokens, diagonalPath, options) {
      const newLen = newTokens.length, oldLen = oldTokens.length;
      let oldPos = basePath.oldPos, newPos = oldPos - diagonalPath, commonCount = 0;
      while (newPos + 1 < newLen && oldPos + 1 < oldLen && this.equals(oldTokens[oldPos + 1], newTokens[newPos + 1], options)) {
        newPos++;
        oldPos++;
        commonCount++;
        if (options.oneChangePerToken) {
          basePath.lastComponent = { count: 1, previousComponent: basePath.lastComponent, added: false, removed: false };
        }
      }
      if (commonCount && !options.oneChangePerToken) {
        basePath.lastComponent = { count: commonCount, previousComponent: basePath.lastComponent, added: false, removed: false };
      }
      basePath.oldPos = oldPos;
      return newPos;
    }
    equals(left, right, options) {
      if (options.comparator) {
        return options.comparator(left, right);
      } else {
        return left === right || !!options.ignoreCase && left.toLowerCase() === right.toLowerCase();
      }
    }
    removeEmpty(array) {
      const ret = [];
      for (let i = 0; i < array.length; i++) {
        if (array[i]) {
          ret.push(array[i]);
        }
      }
      return ret;
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    castInput(value, options) {
      return value;
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    tokenize(value, options) {
      return Array.from(value);
    }
    join(chars) {
      return chars.join("");
    }
    postProcess(changeObjects, options) {
      return changeObjects;
    }
    get useLongestToken() {
      return false;
    }
    buildValues(lastComponent, newTokens, oldTokens) {
      const components = [];
      let nextComponent;
      while (lastComponent) {
        components.push(lastComponent);
        nextComponent = lastComponent.previousComponent;
        delete lastComponent.previousComponent;
        lastComponent = nextComponent;
      }
      components.reverse();
      const componentLen = components.length;
      let componentPos = 0, newPos = 0, oldPos = 0;
      for (; componentPos < componentLen; componentPos++) {
        const component = components[componentPos];
        if (!component.removed) {
          if (!component.added && this.useLongestToken) {
            let value = newTokens.slice(newPos, newPos + component.count);
            value = value.map(function(value2, i) {
              const oldValue = oldTokens[oldPos + i];
              return oldValue.length > value2.length ? oldValue : value2;
            });
            component.value = this.join(value);
          } else {
            component.value = this.join(newTokens.slice(newPos, newPos + component.count));
          }
          newPos += component.count;
          if (!component.added) {
            oldPos += component.count;
          }
        } else {
          component.value = this.join(oldTokens.slice(oldPos, oldPos + component.count));
          oldPos += component.count;
        }
      }
      return components;
    }
  };

  // AIPM-Workbench/node_modules/diff/libesm/diff/character.js
  var CharacterDiff = class extends Diff {
  };
  var characterDiff = new CharacterDiff();
  function diffChars(oldStr, newStr, options) {
    return characterDiff.diff(oldStr, newStr, options);
  }

  // AIPM-Workbench/node_modules/diff/libesm/diff/array.js
  var ArrayDiff = class extends Diff {
    tokenize(value) {
      return value.slice();
    }
    join(value) {
      return value;
    }
    removeEmpty(value) {
      return value;
    }
  };
  var arrayDiff = new ArrayDiff();
  function diffArrays(oldArr, newArr, options) {
    return arrayDiff.diff(oldArr, newArr, options);
  }

  // AIPM-Workbench/app/review-signals.mjs
  var quantities = /(?:[<>≤≥]=?\s*)?(?:\d+(?:[.:]\d+)*\s*(?:%|％|ms|秒钟?|分钟|小时|毫秒|个|天|周|月|年|条|次|人|份|项|页|元|分|字|行|步|台|万|亿|GB|MB|KB)?|[零一二两三四五六七八九十百千万]+(?:秒|分钟|小时|天|周|个月|个|条|次|人|份|项|页|元|字|行|步|台))/giu;
  var conditions = /不得|禁止|不允许|不能|不应|无需|不超过|不少于|不低于|不高于|不包含|必须|至少|至多|最多|超过|仅限|允许|待确认|待补充|待定|TBD|TODO/giu;
  function tokens(text, pattern) {
    return (text.normalize("NFKC").match(pattern) || []).map((v) => v.replace(/\s/g, ""));
  }
  function display(words) {
    return words.slice(0, 4).map((v) => v.length > 22 ? v.slice(0, 20) + "\u2026" : v).join("\u3001") + (words.length > 4 ? " \u7B49 " + words.length + " \u5904" : "");
  }
  function reviewSignals(before, after) {
    if (!before?.trim() || before === after) return [];
    if (before.length + after.length > 1e5) return ["\u957F\u6587\u6863\u672A\u81EA\u52A8\u6BD4\u5BF9\uFF0C\u8BF7\u6838\u5BF9\u6570\u5B57\u4E0E\u7EA6\u675F\u3002"];
    const notes = [];
    for (const [name, pattern] of [["\u6570\u91CF\u4E0E\u65F6\u95F4", quantities], ["\u7EA6\u675F\u4E0E\u5F85\u5B9A\u9879", conditions]]) {
      const a = tokens(before, pattern), b = tokens(after, pattern);
      const changes = diffArrays(a, b, { maxEditLength: 200, timeout: 50 });
      if (!changes) {
        notes.push(name + "\u6539\u52A8\u8F83\u591A\uFF0C\u8BF7\u67E5\u770B\u5168\u6587\u3002");
        continue;
      }
      const removed = changes.filter((c) => c.removed).flatMap((c) => c.value);
      const added = changes.filter((c) => c.added).flatMap((c) => c.value);
      if (removed.length || added.length) {
        notes.push(name + " \xB7 " + [removed.length ? "\u79FB\u9664 " + display(removed) : "", added.length ? "\u65B0\u589E " + display(added) : ""].filter(Boolean).join(" / "));
      }
    }
    return notes;
  }

  // AIPM-Workbench/app/criteria-review.mjs
  function acceptCriteria(previous, policy, rule, input) {
    const criteria = input.trim();
    if (!criteria || criteria.length > 150 || !rule.trim() || !["flag", "hold"].includes(policy)) {
      throw new RangeError("\u8BF7\u5148\u9009\u62E9\u5904\u7406\u89C4\u5219\u5E76\u586B\u5199 1 \u81F3 150 \u5B57\u7684\u9A8C\u6536\u6807\u51C6\u3002");
    }
    const revision = (previous?.revision ?? 0) + 1;
    const delta = previous ? diffChars(previous.criteria, criteria).map(
      ({ added, removed, value }) => Object.freeze({ kind: added ? "add" : removed ? "remove" : "same", text: value })
    ) : [];
    const ruleChanged = Boolean(previous && previous.rule !== rule);
    return Object.freeze({ revision, policy, rule, criteria, ruleChanged, delta: Object.freeze(delta) });
  }

  // CinePilot/apps/web/src/pages/workspace/panels/director/subtitleTrack.ts
  function timestamp(ms, separator) {
    const pad = (value, length = 2) => String(Math.floor(value)).padStart(length, "0");
    return pad(ms / 36e5) + ":" + pad(ms / 6e4 % 60) + ":" + pad(ms / 1e3 % 60) + separator + pad(ms % 1e3, 3);
  }
  function subtitleReview(entries) {
    const vtt = [];
    const srt = [];
    const issues = [];
    let end = 0;
    let peak = 0;
    let peakShot = 0;
    const segments = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("zh") : null;
    for (const [index, { start, version }] of entries.entries()) {
      const text = version.subtitle.replace(/[\r\n\u0000]+/g, " ").trim();
      if (!text) continue;
      const from = Math.round((start + Math.max(0, version.subtitleStart ?? 0)) * 1e3);
      const to = Math.round((start + Math.min(version.duration, version.subtitleEnd ?? version.duration)) * 1e3);
      if (!Number.isFinite(version.duration) || !Number.isSafeInteger(from) || !Number.isSafeInteger(to) || from < 0 || to <= from || from < end) {
        issues.push("\u7B2C " + (index + 1) + " \u955C" + (from < end && from >= 0 ? "\u4E0E\u524D\u955C\u91CD\u53E0" : "\u65F6\u95F4\u65E0\u6548"));
        continue;
      }
      const visible = text.replace(/\s/g, "");
      const count = segments ? Array.from(segments.segment(visible)).length : Array.from(visible).length;
      const speed = count * 1e3 / (to - from);
      if (speed > peak) {
        peak = speed;
        peakShot = index + 1;
      }
      end = to;
      const escaped = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      vtt.push(timestamp(from, ".") + " --> " + timestamp(to, ".") + "\n" + escaped);
      srt.push(srt.length + 1 + "\r\n" + timestamp(from, ",") + " --> " + timestamp(to, ",") + "\r\n" + escaped);
    }
    const ready = vtt.length > 0 && issues.length === 0;
    return {
      issues,
      count: vtt.length,
      peakShot,
      peak: Number(peak.toFixed(1)),
      vtt: ready ? "WEBVTT\n\n" + vtt.join("\n\n") + "\n\n" : "",
      srt: ready ? srt.join("\r\n\r\n") + "\r\n\r\n" : ""
    };
  }
  function downloadSubtitles(track, name, format = "vtt") {
    if (!track) return;
    const link = document.createElement("a");
    const type = format === "vtt" ? "text/vtt" : "application/x-subrip";
    const url = URL.createObjectURL(new Blob([track], { type: type + ";charset=utf-8" }));
    link.href = url;
    link.download = name + "." + format;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 3e4);
  }
  return __toCommonJS(entry_exports);
})();
