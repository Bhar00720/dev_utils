/* ==========================================================================
   CORELUME STUDIO // 03 — DEV UTILS
   100% Client-Side Developer Studio
   ========================================================================== */

(() => {
  'use strict';

  // ------------------------------------------------------------------------
  // 1. Core Utilities: Theme, Web Audio Micro-SFX, Toast, Clipboard, Escaping
  // ------------------------------------------------------------------------
  let sfxEnabled = false;
  try {
    sfxEnabled = localStorage.getItem('corelume-sfx') === 'true';
  } catch (e) {
    sfxEnabled = false;
  }

  let audioCtx = null;
  function triggerClickSynth(ctx, freq) {
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.85, now);
    master.connect(ctx.destination);

    // Layer 1: Tactile mechanical body thock (pitch sweep)
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(freq * 1.35, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(Math.max(110, freq * 0.45), now + 0.042);
    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.linearRampToValueAtTime(0.45, now + 0.002);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(master);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.052);

    // Layer 2: Crisp high-frequency switch snap transient
    const snapOsc = ctx.createOscillator();
    const snapFilter = ctx.createBiquadFilter();
    const snapGain = ctx.createGain();
    snapOsc.type = 'square';
    snapOsc.frequency.setValueAtTime(freq * 3.0, now);
    snapOsc.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 0.018);
    snapFilter.type = 'bandpass';
    snapFilter.frequency.setValueAtTime(2200, now);
    snapFilter.Q.setValueAtTime(1.2, now);
    snapGain.gain.setValueAtTime(0.001, now);
    snapGain.gain.linearRampToValueAtTime(0.28, now + 0.0015);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    snapOsc.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(master);
    snapOsc.start(now);
    snapOsc.stop(now + 0.025);
  }

  function playClick(freq = 540) {
    if (!sfxEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().then(() => triggerClickSynth(audioCtx, freq)).catch(() => {});
      } else {
        triggerClickSynth(audioCtx, freq);
      }
    } catch (e) {
      // Ignore audio errors on restricted environments
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  let toastTimer = null;
  function showToast(msg, isError = false) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.toggle('error', Boolean(isError));
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  }

  function copyText(text, label = 'Copied to clipboard') {
    if (text === undefined || text === null || text === '') {
      showToast('Nothing to copy', true);
      return;
    }
    const str = String(text);
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(str)
        .then(() => {
          playClick(660);
          showToast(label);
        })
        .catch(() => fallbackCopy(str, label));
    } else {
      fallbackCopy(str, label);
    }
  }

  function fallbackCopy(str, label) {
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      playClick(660);
      showToast(label);
    } catch (e) {
      showToast('Copy failed', true);
    }
  }

  function setStatus(elId, text, tone = '') {
    const el = document.getElementById(elId);
    if (!el) return;
    el.textContent = text;
    el.className = 'status-badge';
    if (tone) el.classList.add(tone);
  }

  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function byteLength(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str).length;
    }
    return unescape(encodeURIComponent(str)).length;
  }

  function formatRelativeTime(targetMs, nowMs = Date.now()) {
    const diffSec = Math.round((targetMs - nowMs) / 1000);
    const abs = Math.abs(diffSec);
    const future = diffSec >= 0;
    const fmt = (val, unit) => (future ? `in ${val}${unit}` : `${val}${unit} ago`);
    if (abs < 60) return fmt(abs, 's');
    const mins = Math.floor(abs / 60);
    const secs = abs % 60;
    if (mins < 60) return future ? `in ${mins}m ${secs}s` : `${mins}m ${secs}s ago`;
    const hrs = Math.floor(mins / 60);
    const remM = mins % 60;
    if (hrs < 24) return future ? `in ${hrs}h ${remM}m` : `${hrs}h ${remM}m ago`;
    const days = Math.floor(hrs / 24);
    const remH = hrs % 24;
    if (days < 30) return future ? `in ${days}d ${remH}h` : `${days}d ${remH}h ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return fmt(months, 'mo');
    return fmt(Math.floor(days / 365), 'y');
  }

  function isTypingInInput(target) {
    if (!target) return false;
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  // ------------------------------------------------------------------------
  // 2. Top Studio Controls, Theme, SFX, Workbench Routing & Modals
  // ------------------------------------------------------------------------
  const WORKBENCHES = [
    { id: 'json-studio', title: 'JSON Studio', icon: 'fa-solid fa-brackets-curly', cat: 'Workbench 1' },
    { id: 'jwt-debugger', title: 'JWT Debugger', icon: 'fa-solid fa-key', cat: 'Workbench 2' },
    { id: 'regex-lab', title: 'Regex Lab', icon: 'fa-solid fa-asterisk', cat: 'Workbench 3' },
    { id: 'diff-checker', title: 'Diff Checker', icon: 'fa-solid fa-code-compare', cat: 'Workbench 4' },
    { id: 'cron-lab', title: 'Cron Lab', icon: 'fa-regular fa-clock', cat: 'Workbench 5' },
    { id: 'epoch-converter', title: 'Epoch & Time', icon: 'fa-solid fa-stopwatch', cat: 'Workbench 6' },
    { id: 'codec-studio', title: 'Base64 & URL', icon: 'fa-solid fa-link', cat: 'Workbench 7' },
    { id: 'crypto-id-studio', title: 'Hash & IDs', icon: 'fa-solid fa-fingerprint', cat: 'Workbench 8' }
  ];

  let syncDiffRailOnShow = null;
  let stepDiffHunkGlobal = null;

  function switchWorkbench(targetId) {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const sections = document.querySelectorAll('.tool-section');
    tabBtns.forEach(btn => {
      const active = btn.dataset.target === targetId;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    sections.forEach(sec => {
      sec.classList.toggle('active', sec.id === targetId);
    });
    if (targetId === 'diff-checker' && typeof syncDiffRailOnShow === 'function') {
      requestAnimationFrame(syncDiffRailOnShow);
    }
    playClick(520);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    const next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    try {
      localStorage.setItem('corelume-theme', next);
    } catch (e) {}
    updateThemeIcon();
    playClick(580);
    showToast(next === 'dark' ? 'Studio Dark enabled' : 'Paper Light enabled');
  }

  function updateThemeIcon() {
    const btn = document.getElementById('btn-theme-toggle');
    if (!btn) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    btn.innerHTML = isDark ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
  }

  function updateSfxButton() {
    const btn = document.getElementById('btn-sfx-toggle');
    if (!btn) return;
    btn.classList.toggle('active-sfx', sfxEnabled);
    btn.innerHTML = sfxEnabled
      ? '<i class="fa-solid fa-volume-high"></i><span>SFX</span>'
      : '<i class="fa-solid fa-volume-xmark"></i><span>SFX</span>';
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-backdrop').forEach(m => m.classList.remove('open'));
  }

  // ------------------------------------------------------------------------
  // 3. Workbench 1: JSON Studio
  // ------------------------------------------------------------------------
  function initJsonStudio() {
    const jsonInput = document.getElementById('json-input');
    const jsonOutput = document.getElementById('json-output');
    const treeView = document.getElementById('json-tree-view');
    const tsRootInput = document.getElementById('ts-root-name');
    const tsOutput = document.getElementById('json-ts-output');
    const exportOutput = document.getElementById('json-export-output');
    let lastExportMode = 'yaml';
    let lastView = 'text';

    function updateJsonStats(raw, out) {
      const inBytes = byteLength(raw);
      const outBytes = byteLength(out);
      const badge = document.getElementById('json-stats-badge');
      if (!badge) return;
      if (!raw.trim()) {
        badge.textContent = '0 B';
        return;
      }
      if (out && outBytes < inBytes && inBytes > 0) {
        const pct = (((inBytes - outBytes) / inBytes) * 100).toFixed(1);
        badge.textContent = `${formatBytes(inBytes)} → ${formatBytes(outBytes)} (-${pct}%)`;
      } else {
        badge.textContent = `${formatBytes(inBytes)} → ${formatBytes(outBytes)}`;
      }
    }

    function sortObjectKeys(val) {
      if (Array.isArray(val)) return val.map(sortObjectKeys);
      if (val && typeof val === 'object') {
        const sorted = {};
        Object.keys(val).sort((a, b) => a.localeCompare(b)).forEach(k => {
          sorted[k] = sortObjectKeys(val[k]);
        });
        return sorted;
      }
      return val;
    }

    function parseJsonInput() {
      const raw = jsonInput.value.trim();
      if (!raw) {
        setStatus('json-status', 'Ready');
        updateJsonStats('', '');
        return { empty: true };
      }
      try {
        const parsed = JSON.parse(raw);
        setStatus('json-status', 'Valid JSON', 'success');
        return { parsed, raw };
      } catch (e) {
        setStatus('json-status', 'Invalid JSON', 'error');
        return { error: e.message, raw };
      }
    }

    function formatJson(spaces) {
      const res = parseJsonInput();
      if (res.empty) return;
      if (res.error) {
        jsonOutput.value = `Syntax Error: ${res.error}`;
        updateJsonStats(res.raw, '');
        return;
      }
      const out = JSON.stringify(res.parsed, null, spaces);
      jsonOutput.value = out;
      updateJsonStats(res.raw, out);
      renderTree(res.parsed);
      playClick();
    }

    function minifyJson() {
      const res = parseJsonInput();
      if (res.empty) return;
      if (res.error) {
        jsonOutput.value = `Syntax Error: ${res.error}`;
        return;
      }
      const out = JSON.stringify(res.parsed);
      jsonOutput.value = out;
      updateJsonStats(res.raw, out);
      renderTree(res.parsed);
      playClick();
    }

    function sortJsonKeys() {
      const res = parseJsonInput();
      if (res.empty) return;
      if (res.error) {
        jsonOutput.value = `Syntax Error: ${res.error}`;
        return;
      }
      const sorted = sortObjectKeys(res.parsed);
      const out = JSON.stringify(sorted, null, 2);
      jsonOutput.value = out;
      updateJsonStats(res.raw, out);
      renderTree(sorted);
      playClick();
      showToast('Keys sorted alphabetically');
    }

    // Interactive Collapsible Tree Viewer with JSONPath copy
    function formatJsonPath(parentPath, key, isArrayItem) {
      if (isArrayItem) return `${parentPath}[${key}]`;
      if (/^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key)) return `${parentPath}.${key}`;
      return `${parentPath}['${String(key).replace(/'/g, "\\'")}']`;
    }

    function buildTreeHtml(val, path = '$', keyLabel = null, isRoot = true) {
      const isArr = Array.isArray(val);
      const isObj = val !== null && typeof val === 'object';
      const keyHtml = keyLabel !== null ? `<span class="tree-key">${escapeHtml(keyLabel)}</span>: ` : '';
      const escapedPath = escapeHtml(path);

      if (!isObj) {
        let valHtml = '';
        if (typeof val === 'string') valHtml = `<span class="tree-str">"${escapeHtml(val)}"</span>`;
        else if (typeof val === 'number') valHtml = `<span class="tree-num">${escapeHtml(val)}</span>`;
        else if (typeof val === 'boolean') valHtml = `<span class="tree-bool">${val}</span>`;
        else valHtml = `<span class="tree-null">null</span>`;

        return `<div class="${isRoot ? 'tree-root' : 'tree-node'}">
          <div class="tree-row" data-jsonpath="${escapedPath}" title="Click to copy ${escapedPath}">
            <span class="tree-toggle">•</span>
            <span>${keyHtml}${valHtml}</span>
          </div>
        </div>`;
      }

      const entries = isArr ? val.map((v, i) => [i, v]) : Object.entries(val);
      const openChar = isArr ? '[' : '{';
      const closeChar = isArr ? ']' : '}';
      const countLabel = isArr ? `${entries.length} items` : `${entries.length} keys`;

      const childrenHtml = entries
        .map(([k, v]) => buildTreeHtml(v, formatJsonPath(path, k, isArr), isArr ? `[${k}]` : k, false))
        .join('');

      return `<div class="${isRoot ? 'tree-root' : 'tree-node'}">
        <div class="tree-row tree-branch" data-jsonpath="${escapedPath}" title="Click to copy ${escapedPath}">
          <span class="tree-toggle" data-toggle-branch="1"><i class="fa-solid fa-caret-down"></i></span>
          <span>${keyHtml}<span class="tree-meta">${openChar} ${countLabel} ${closeChar}</span></span>
        </div>
        <div class="tree-children">${childrenHtml}</div>
      </div>`;
    }

    function renderTree(parsed) {
      if (parsed === undefined) {
        const res = parseJsonInput();
        if (res.empty) {
          treeView.textContent = 'Paste valid JSON to inspect interactive tree...';
          return;
        }
        if (res.error) {
          treeView.innerHTML = `<span style="color: var(--bad);">${escapeHtml(res.error)}</span>`;
          return;
        }
        parsed = res.parsed;
      }
      treeView.innerHTML = buildTreeHtml(parsed, '$', null, true);
    }

    treeView.addEventListener('click', (e) => {
      const toggleEl = e.target.closest('[data-toggle-branch]');
      if (toggleEl) {
        e.stopPropagation();
        const branch = toggleEl.closest('.tree-node, .tree-root');
        const children = branch && branch.querySelector(':scope > .tree-children');
        if (children) {
          const collapsed = children.classList.toggle('collapsed');
          toggleEl.innerHTML = collapsed
            ? '<i class="fa-solid fa-caret-right"></i>'
            : '<i class="fa-solid fa-caret-down"></i>';
        }
        return;
      }
      const row = e.target.closest('.tree-row');
      if (row && row.dataset.jsonpath) {
        copyText(row.dataset.jsonpath, `Copied ${row.dataset.jsonpath}`);
      }
    });

    document.getElementById('btn-tree-expand').addEventListener('click', () => {
      treeView.querySelectorAll('.tree-children').forEach(el => el.classList.remove('collapsed'));
      treeView.querySelectorAll('[data-toggle-branch]').forEach(el => {
        el.innerHTML = '<i class="fa-solid fa-caret-down"></i>';
      });
    });

    document.getElementById('btn-tree-collapse').addEventListener('click', () => {
      treeView.querySelectorAll('.tree-node > .tree-children').forEach(el => el.classList.add('collapsed'));
      treeView.querySelectorAll('.tree-node > .tree-row [data-toggle-branch]').forEach(el => {
        el.innerHTML = '<i class="fa-solid fa-caret-right"></i>';
      });
    });

    // JSON -> TypeScript Interface Generator (handles nested objects, arrays, unions)
    function toPascalCase(str) {
      const cleaned = String(str).replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase()).replace(/[^a-zA-Z0-9]/g, '');
      if (!cleaned) return 'Item';
      return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    }

    function jsonToTypeScript(rootVal, rootName = 'RootObject') {
      const interfaces = new Map();

      function inferType(val, hintName) {
        if (val === null) return 'null';
        if (Array.isArray(val)) {
          if (val.length === 0) return 'unknown[]';
          const types = new Set();
          const objItems = [];
          val.forEach(item => {
            if (item !== null && typeof item === 'object' && !Array.isArray(item)) {
              objItems.push(item);
            } else {
              types.add(inferType(item, `${hintName}Item`));
            }
          });
          if (objItems.length > 0) {
            const merged = mergeObjects(objItems, `${hintName}Item`);
            types.add(merged);
          }
          const union = Array.from(types).join(' | ');
          return types.size > 1 ? `(${union})[]` : `${union}[]`;
        }
        if (typeof val === 'object') {
          return buildInterface(val, toPascalCase(hintName));
        }
        return typeof val;
      }

      function mergeObjects(objects, nameHint) {
        const ifaceName = uniqueName(toPascalCase(nameHint));
        const keyMap = new Map();
        objects.forEach(obj => {
          Object.keys(obj).forEach(k => {
            if (!keyMap.has(k)) keyMap.set(k, { values: [], count: 0 });
            const entry = keyMap.get(k);
            entry.values.push(obj[k]);
            entry.count += 1;
          });
        });

        const lines = [];
        keyMap.forEach((info, key) => {
          const isOptional = info.count < objects.length;
          const typeSet = new Set();
          const nestedObjs = [];
          info.values.forEach(v => {
            if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
              nestedObjs.push(v);
            } else {
              typeSet.add(inferType(v, key));
            }
          });
          if (nestedObjs.length > 0) {
            typeSet.add(mergeObjects(nestedObjs, key));
          }
          const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : `'${key.replace(/'/g, "\\'")}'`;
          lines.push(`  ${safeKey}${isOptional ? '?' : ''}: ${Array.from(typeSet).join(' | ') || 'unknown'};`);
        });

        interfaces.set(ifaceName, `export interface ${ifaceName} {\n${lines.join('\n')}\n}`);
        return ifaceName;
      }

      function uniqueName(base) {
        if (!interfaces.has(base)) return base;
        let idx = 2;
        while (interfaces.has(`${base}${idx}`)) idx++;
        return `${base}${idx}`;
      }

      function buildInterface(obj, nameHint) {
        const ifaceName = uniqueName(nameHint);
        // Reserve slot before recursing
        interfaces.set(ifaceName, '');
        const lines = Object.keys(obj).map(key => {
          const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(key) ? key : `'${key.replace(/'/g, "\\'")}'`;
          const tsType = inferType(obj[key], key);
          return `  ${safeKey}: ${tsType};`;
        });
        interfaces.set(ifaceName, `export interface ${ifaceName} {\n${lines.join('\n')}\n}`);
        return ifaceName;
      }

      const cleanRoot = toPascalCase(rootName || 'RootObject');
      if (rootVal !== null && typeof rootVal === 'object' && !Array.isArray(rootVal)) {
        buildInterface(rootVal, cleanRoot);
        return Array.from(interfaces.values()).reverse().join('\n\n');
      }
      const rootType = inferType(rootVal, cleanRoot);
      const extra = Array.from(interfaces.values()).reverse().join('\n\n');
      return `${extra ? extra + '\n\n' : ''}export type ${cleanRoot} = ${rootType};`;
    }

    function generateTs() {
      const res = parseJsonInput();
      if (res.empty) return;
      if (res.error) {
        tsOutput.value = `Syntax Error: ${res.error}`;
        return;
      }
      tsOutput.value = jsonToTypeScript(res.parsed, tsRootInput.value.trim() || 'RootObject');
      playClick();
    }

    // JSON -> YAML
    function jsonToYaml(val, indent = 0) {
      const pad = '  '.repeat(indent);
      if (val === null) return 'null';
      if (typeof val === 'boolean' || typeof val === 'number') return String(val);
      if (typeof val === 'string') {
        if (val === '' || /[:#\n\r\t{}[\],&*!|>'"%@`]/.test(val) || /^\s|\s$/.test(val) || /^(true|false|null|\d+(\.\d+)?)$/i.test(val)) {
          return JSON.stringify(val);
        }
        return val;
      }
      if (Array.isArray(val)) {
        if (val.length === 0) return '[]';
        return val.map(item => {
          if (item !== null && typeof item === 'object') {
            const nested = jsonToYaml(item, indent + 1);
            const lines = nested.split('\n');
            return `${pad}- ${lines[0].trimStart()}\n${lines.slice(1).join('\n')}`.trimEnd();
          }
          return `${pad}- ${jsonToYaml(item, indent + 1)}`;
        }).join('\n');
      }
      const keys = Object.keys(val);
      if (keys.length === 0) return '{}';
      return keys.map(k => {
        const safeK = /^[a-zA-Z0-9_-]+$/.test(k) ? k : JSON.stringify(k);
        const v = val[k];
        if (v !== null && typeof v === 'object' && ((Array.isArray(v) && v.length > 0) || (!Array.isArray(v) && Object.keys(v).length > 0))) {
          return `${pad}${safeK}:\n${jsonToYaml(v, indent + 1)}`;
        }
        return `${pad}${safeK}: ${jsonToYaml(v, indent + 1)}`;
      }).join('\n');
    }

    // JSON -> CSV
    function flattenObj(obj, prefix = '', out = {}) {
      if (obj === null || typeof obj !== 'object') {
        out[prefix || 'value'] = obj;
        return out;
      }
      if (Array.isArray(obj)) {
        out[prefix || 'value'] = JSON.stringify(obj);
        return out;
      }
      const keys = Object.keys(obj);
      if (keys.length === 0 && prefix) {
        out[prefix] = '';
        return out;
      }
      keys.forEach(k => {
        const nextKey = prefix ? `${prefix}.${k}` : k;
        const v = obj[k];
        if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
          flattenObj(v, nextKey, out);
        } else if (Array.isArray(v)) {
          out[nextKey] = JSON.stringify(v);
        } else {
          out[nextKey] = v;
        }
      });
      return out;
    }

    function csvEscape(v) {
      if (v === undefined || v === null) return '';
      const s = String(v);
      if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    }

    function jsonToCsv(data) {
      const rows = Array.isArray(data) ? data : [data];
      if (rows.length === 0) return '';
      const flattened = rows.map(r => flattenObj(r));
      const headerSet = new Set();
      flattened.forEach(r => Object.keys(r).forEach(k => headerSet.add(k)));
      const headers = Array.from(headerSet);
      const lines = [headers.map(csvEscape).join(',')];
      flattened.forEach(r => {
        lines.push(headers.map(h => csvEscape(r[h])).join(','));
      });
      return lines.join('\n');
    }

    function exportYaml() {
      const res = parseJsonInput();
      if (res.empty) return;
      if (res.error) { exportOutput.value = `Syntax Error: ${res.error}`; return; }
      lastExportMode = 'yaml';
      exportOutput.value = jsonToYaml(res.parsed);
      playClick();
    }

    function exportCsv() {
      const res = parseJsonInput();
      if (res.empty) return;
      if (res.error) { exportOutput.value = `Syntax Error: ${res.error}`; return; }
      lastExportMode = 'csv';
      exportOutput.value = jsonToCsv(res.parsed);
      playClick();
    }

    // View subtabs inside JSON Studio
    const viewPanels = {
      text: document.getElementById('json-view-text'),
      tree: document.getElementById('json-view-tree'),
      ts: document.getElementById('json-view-ts'),
      export: document.getElementById('json-view-export')
    };

    document.querySelectorAll('#json-view-tabs .subtab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.jsonView;
        lastView = view;
        document.querySelectorAll('#json-view-tabs .subtab-btn').forEach(b => b.classList.toggle('active', b === btn));
        Object.keys(viewPanels).forEach(k => {
          viewPanels[k].style.display = k === view ? 'block' : 'none';
        });
        if (view === 'tree') renderTree();
        if (view === 'ts') generateTs();
        if (view === 'export') (lastExportMode === 'csv' ? exportCsv() : exportYaml());
        playClick(500);
      });
    });

    document.getElementById('btn-json-format-2').addEventListener('click', () => formatJson(2));
    document.getElementById('btn-json-format-4').addEventListener('click', () => formatJson(4));
    document.getElementById('btn-json-minify').addEventListener('click', minifyJson);
    document.getElementById('btn-json-sort').addEventListener('click', sortJsonKeys);
    document.getElementById('btn-json-to-ts').addEventListener('click', generateTs);
    document.getElementById('btn-json-yaml').addEventListener('click', exportYaml);
    document.getElementById('btn-json-csv').addEventListener('click', exportCsv);

    document.getElementById('btn-json-sample').addEventListener('click', () => {
      jsonInput.value = JSON.stringify({
        service: 'corelume-api',
        version: '2.4.0',
        active: true,
        regions: ['us-east', 'eu-central'],
        users: [
          { id: 101, email: 'ada@corelumetech.in', role: 'admin', verified: true },
          { id: 102, email: 'grace@corelumetech.in', role: 'editor', verified: false, team: 'infra' }
        ],
        limits: { rpm: 1200, burst: 250 }
      }, null, 2);
      formatJson(2);
      if (lastView === 'ts') generateTs();
      if (lastView === 'export') exportYaml();
    });

    document.getElementById('btn-json-copy').addEventListener('click', () => {
      let val = jsonOutput.value;
      if (lastView === 'ts') val = tsOutput.value;
      if (lastView === 'export') val = exportOutput.value;
      copyText(val, 'JSON output copied');
    });

    document.getElementById('btn-json-download').addEventListener('click', () => {
      const content = jsonOutput.value || jsonInput.value;
      if (!content.trim()) {
        showToast('Nothing to download', true);
        return;
      }
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'corelume-formatted.json';
      a.click();
      URL.revokeObjectURL(url);
      playClick(640);
      showToast('Downloaded corelume-formatted.json');
    });

    document.getElementById('btn-json-clear').addEventListener('click', () => {
      jsonInput.value = '';
      jsonOutput.value = '';
      tsOutput.value = '';
      exportOutput.value = '';
      treeView.textContent = 'Paste valid JSON to inspect interactive tree...';
      setStatus('json-status', 'Ready');
      updateJsonStats('', '');
      playClick(420);
    });

    jsonInput.addEventListener('input', () => {
      const res = parseJsonInput();
      if (res.empty) return;
      if (res.error) {
        updateJsonStats(res.raw, '');
        if (lastView === 'tree') renderTree();
        return;
      }
      if (lastView === 'tree') renderTree(res.parsed);
      updateJsonStats(res.raw, jsonOutput.value || res.raw);
    });
  }

  // ------------------------------------------------------------------------
  // 4. Workbench 2: JWT Debugger
  // ------------------------------------------------------------------------
  function base64UrlDecode(str) {
    let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    if (typeof TextDecoder !== 'undefined') return new TextDecoder().decode(bytes);
    return decodeURIComponent(escape(bin));
  }

  function base64UrlEncodeBytes(wordArray) {
    return CryptoJS.enc.Base64.stringify(wordArray)
      .replace(/=+$/, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  }

  function syntaxHighlightJsonHtml(obj) {
    const jsonStr = JSON.stringify(obj, null, 2);
    return escapeHtml(jsonStr).replace(
      /(&quot;(?:\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\&])*&quot;(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      (match) => {
        if (/^&quot;/.test(match)) {
          if (/:$/.test(match)) return `<span class="tree-key">${match}</span>`;
          return `<span class="tree-str">${match}</span>`;
        }
        if (/true|false/.test(match)) return `<span class="tree-bool">${match}</span>`;
        if (/null/.test(match)) return `<span class="tree-null">${match}</span>`;
        return `<span class="tree-num">${match}</span>`;
      }
    );
  }

  function initJwtDebugger() {
    const jwtInput = document.getElementById('jwt-input');
    const headerView = document.getElementById('jwt-header-view');
    const payloadView = document.getElementById('jwt-payload-view');
    const sigView = document.getElementById('jwt-signature-view');
    const secretInput = document.getElementById('jwt-secret');
    const claimsBody = document.getElementById('jwt-claims-tbody');
    let currentExpMs = null;
    let currentHeaderText = '';
    let currentPayloadText = '';
    let currentSigText = '';

    function updateJwtCountdown() {
      const expBadge = document.getElementById('jwt-exp-badge');
      if (!expBadge) return;
      if (currentExpMs === null) return;
      const now = Date.now();
      if (currentExpMs > now) {
        expBadge.textContent = `Valid • Expires ${formatRelativeTime(currentExpMs, now)}`;
        expBadge.className = 'status-badge success';
      } else {
        expBadge.textContent = `Expired ${formatRelativeTime(currentExpMs, now)}`;
        expBadge.className = 'status-badge error';
      }
    }

    function verifyJwtSignature(parts, alg) {
      const sigStatus = document.getElementById('jwt-sig-status');
      const secret = secretInput.value;
      if (!secret) {
        sigStatus.textContent = 'Enter secret to verify';
        sigStatus.className = 'status-badge';
        return;
      }
      if (typeof CryptoJS === 'undefined') {
        sigStatus.textContent = 'CryptoJS unavailable';
        sigStatus.className = 'status-badge warn';
        return;
      }
      const signingInput = `${parts[0]}.${parts[1]}`;
      let hash = null;
      if (alg === 'HS256') hash = CryptoJS.HmacSHA256(signingInput, secret);
      else if (alg === 'HS384') hash = CryptoJS.HmacSHA384(signingInput, secret);
      else if (alg === 'HS512') hash = CryptoJS.HmacSHA512(signingInput, secret);
      else {
        sigStatus.textContent = `Client verify supports HS256/384/512 (${alg})`;
        sigStatus.className = 'status-badge warn';
        return;
      }
      const expected = base64UrlEncodeBytes(hash);
      if (expected === parts[2]) {
        sigStatus.textContent = 'Signature Verified';
        sigStatus.className = 'status-badge success';
      } else {
        sigStatus.textContent = 'Invalid Signature';
        sigStatus.className = 'status-badge error';
      }
    }

    function decodeJwt() {
      const raw = jwtInput.value.trim();
      const expBadge = document.getElementById('jwt-exp-badge');
      const algBadge = document.getElementById('jwt-alg-badge');
      currentExpMs = null;

      if (!raw) {
        headerView.textContent = '{}';
        payloadView.textContent = '{}';
        sigView.textContent = '—';
        algBadge.textContent = 'ALG: —';
        expBadge.textContent = 'No Token';
        expBadge.className = 'status-badge';
        setStatus('jwt-status', 'Ready');
        claimsBody.innerHTML = '<tr><td colspan="3" style="color: var(--ink-subtle);">Paste a JWT to inspect registered claims (iat, exp, nbf, iss, sub).</td></tr>';
        return;
      }

      const parts = raw.split('.');
      if (parts.length !== 3) {
        setStatus('jwt-status', 'Invalid JWT structure', 'error');
        expBadge.textContent = 'Malformed';
        expBadge.className = 'status-badge error';
        return;
      }

      try {
        const header = JSON.parse(base64UrlDecode(parts[0]));
        const payload = JSON.parse(base64UrlDecode(parts[1]));

        currentHeaderText = JSON.stringify(header, null, 2);
        currentPayloadText = JSON.stringify(payload, null, 2);
        currentSigText = parts[2];

        headerView.innerHTML = syntaxHighlightJsonHtml(header);
        payloadView.innerHTML = syntaxHighlightJsonHtml(payload);
        sigView.textContent = parts[2] || '(empty)';

        const alg = header.alg || 'none';
        algBadge.textContent = `ALG: ${alg}`;
        setStatus('jwt-status', 'Decoded', 'success');

        if (typeof payload.exp === 'number') {
          currentExpMs = payload.exp * 1000;
          updateJwtCountdown();
        } else {
          expBadge.textContent = 'No exp claim';
          expBadge.className = 'status-badge warn';
        }

        const claimMeta = {
          iat: 'Issued At',
          exp: 'Expiration Time',
          nbf: 'Not Before',
          iss: 'Issuer',
          sub: 'Subject',
          aud: 'Audience',
          jti: 'JWT ID'
        };

        const rows = [];
        Object.keys(payload).forEach(k => {
          const val = payload[k];
          let interp = claimMeta[k] || 'Custom Claim';
          if ((k === 'iat' || k === 'exp' || k === 'nbf') && typeof val === 'number') {
            const d = new Date(val * 1000);
            interp = `${claimMeta[k]}: ${d.toLocaleString()} (${d.toISOString()}, ${formatRelativeTime(d.getTime())})`;
          }
          rows.push(`<tr>
            <td class="mono"><strong>${escapeHtml(k)}</strong></td>
            <td class="mono">${escapeHtml(typeof val === 'object' ? JSON.stringify(val) : String(val))}</td>
            <td>${escapeHtml(interp)}</td>
          </tr>`);
        });
        claimsBody.innerHTML = rows.length ? rows.join('') : '<tr><td colspan="3">Empty payload</td></tr>';

        verifyJwtSignature(parts, alg);
      } catch (e) {
        setStatus('jwt-status', 'Decode Failed', 'error');
        headerView.textContent = `Error: ${e.message}`;
        payloadView.textContent = '';
      }
    }

    setInterval(updateJwtCountdown, 1000);

    document.getElementById('btn-jwt-sample').addEventListener('click', () => {
      const nowSec = Math.floor(Date.now() / 1000);
      const header = { alg: 'HS256', typ: 'JWT' };
      const payload = {
        sub: 'usr_98412',
        name: 'Corelume Engineer',
        role: 'admin',
        iss: 'https://auth.corelumetech.in',
        iat: nowSec - 300,
        nbf: nowSec - 300,
        exp: nowSec + 8040
      };
      const enc = (obj) => {
        const str = JSON.stringify(obj);
        const bytes = new TextEncoder().encode(str);
        let bin = '';
        bytes.forEach(b => { bin += String.fromCharCode(b); });
        return btoa(bin).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
      };
      const h = enc(header);
      const p = enc(payload);
      const sig = typeof CryptoJS !== 'undefined'
        ? base64UrlEncodeBytes(CryptoJS.HmacSHA256(`${h}.${p}`, 'corelume-demo-secret'))
        : 'demoSignature';
      jwtInput.value = `${h}.${p}.${sig}`;
      secretInput.value = 'corelume-demo-secret';
      decodeJwt();
      playClick();
    });

    document.getElementById('btn-jwt-clear').addEventListener('click', () => {
      jwtInput.value = '';
      secretInput.value = '';
      decodeJwt();
      playClick(420);
    });

    document.getElementById('btn-copy-jwt-header').addEventListener('click', () => copyText(currentHeaderText, 'JWT Header copied'));
    document.getElementById('btn-copy-jwt-payload').addEventListener('click', () => copyText(currentPayloadText, 'JWT Payload copied'));
    document.getElementById('btn-copy-jwt-sig').addEventListener('click', () => copyText(currentSigText, 'JWT Signature copied'));

    jwtInput.addEventListener('input', decodeJwt);
    secretInput.addEventListener('input', decodeJwt);
  }

  // ------------------------------------------------------------------------
  // 5. Workbench 3: Interactive Regex Lab
  // ------------------------------------------------------------------------
  function initRegexLab() {
    const patternInput = document.getElementById('regex-pattern');
    const testInput = document.getElementById('regex-test-input');
    const previewBox = document.getElementById('regex-highlight-preview');
    const replaceInput = document.getElementById('regex-replace-input');
    const replaceOutput = document.getElementById('regex-replace-output');
    const matchesTbody = document.getElementById('regex-matches-tbody');

    const PRESETS = {
      email: {
        pattern: '([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})',
        sample: 'Contact dev@corelumetech.in or ops-team@example.org for deployment keys.',
        replace: '[$1 at $2]'
      },
      url: {
        pattern: '(https?:\\/\\/)([\\w.-]+)(:\\d+)?(\\/[^\\s]*)?',
        sample: 'Visit https://dev-tools.corelumetech.in/ or http://localhost:8080/api/v1?ok=1',
        replace: '$2$4'
      },
      ipv4: {
        pattern: '\\b(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)(?:\\.(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)){3}\\b',
        sample: 'Primary DNS 1.1.1.1, Localhost 127.0.0.1, Invalid 999.10.0.1, Gateway 192.168.1.1',
        replace: '[IP:$&]'
      },
      isodate: {
        pattern: '(\\d{4})-(\\d{2})-(\\d{2})(?:T(\\d{2}:\\d{2}:\\d{2}(?:\\.\\d+)?)(Z|[+-]\\d{2}:\\d{2})?)?',
        sample: 'Build at 2026-12-11T10:24:47Z; release date 2026-12-31.',
        replace: '$1/$2/$3'
      },
      semver: {
        pattern: '\\bv?(\\d+)\\.(\\d+)\\.(\\d+)(?:-([0-9A-Za-z.-]+))?(?:\\+([0-9A-Za-z.-]+))?\\b',
        sample: 'Upgrading core from v1.4.2 to 2.0.0-beta.1+build.42',
        replace: 'major=$1 minor=$2 patch=$3'
      },
      hex: {
        pattern: '#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\\b',
        sample: 'Palette: #05855B, paper #F5F3EE, ink #161614, short #fff.',
        replace: 'color($&)'
      }
    };

    function getFlags() {
      return ['g', 'i', 'm', 's']
        .filter(f => document.getElementById(`flag-${f}`).classList.contains('active'))
        .join('');
    }

    function runRegex() {
      const pattern = patternInput.value;
      const text = testInput.value;
      const flags = getFlags();

      if (!pattern) {
        previewBox.innerHTML = escapeHtml(text);
        replaceOutput.value = text;
        matchesTbody.innerHTML = '<tr><td colspan="4" style="color: var(--ink-subtle);">Enter a regex pattern.</td></tr>';
        setStatus('regex-status', '0 Matches');
        return;
      }

      let rx;
      try {
        rx = new RegExp(pattern, flags);
      } catch (e) {
        setStatus('regex-status', 'Invalid Pattern', 'error');
        previewBox.innerHTML = `<span style="color: var(--bad);">${escapeHtml(e.message)}</span>`;
        replaceOutput.value = '';
        matchesTbody.innerHTML = '';
        return;
      }

      const matches = [];
      if (flags.includes('g')) {
        let m;
        while ((m = rx.exec(text)) !== null) {
          matches.push({ index: m.index, text: m[0], groups: m.slice(1) });
          if (m[0].length === 0) rx.lastIndex++;
          if (matches.length >= 500) break;
        }
      } else {
        const m = rx.exec(text);
        if (m) matches.push({ index: m.index, text: m[0], groups: m.slice(1) });
      }

      // Build XSS-safe highlighted preview
      let cursor = 0;
      let html = '';
      matches.forEach((m, idx) => {
        if (m.index > cursor) {
          html += escapeHtml(text.slice(cursor, m.index));
        }
        const cls = idx % 2 === 1 ? 'rx-match alt' : 'rx-match';
        const matchBody = m.text.length ? escapeHtml(m.text) : '∅';
        html += `<mark class="${cls}">${matchBody}</mark>`;
        cursor = m.index + m.text.length;
      });
      if (cursor < text.length) html += escapeHtml(text.slice(cursor));
      previewBox.innerHTML = html || '<span style="color: var(--ink-subtle);">Empty test string</span>';

      // Replace preview
      try {
        const rxReplace = new RegExp(pattern, flags);
        replaceOutput.value = text.replace(rxReplace, replaceInput.value);
      } catch (e) {
        replaceOutput.value = '';
      }

      // Match table
      if (matches.length === 0) {
        matchesTbody.innerHTML = '<tr><td colspan="4" style="color: var(--ink-subtle);">No matches found.</td></tr>';
      } else {
        matchesTbody.innerHTML = matches.map((m, i) => {
          const grpText = m.groups.length
            ? m.groups.map((g, gi) => `$${gi + 1}: ${g === undefined ? 'undefined' : g}`).join(' | ')
            : '—';
          return `<tr>
            <td class="mono">${i + 1}</td>
            <td class="mono">${escapeHtml(m.text)}</td>
            <td class="mono">${m.index}..${m.index + m.text.length}</td>
            <td class="mono">${escapeHtml(grpText)}</td>
          </tr>`;
        }).join('');
      }

      setStatus('regex-status', `${matches.length} Match${matches.length === 1 ? '' : 'es'}`, matches.length ? 'success' : '');
    }

    ['g', 'i', 'm', 's'].forEach(f => {
      document.getElementById(`flag-${f}`).addEventListener('click', (e) => {
        e.currentTarget.classList.toggle('active');
        runRegex();
        playClick();
      });
    });

    document.querySelectorAll('[data-rx-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = PRESETS[btn.dataset.rxPreset];
        if (!p) return;
        patternInput.value = p.pattern;
        testInput.value = p.sample;
        replaceInput.value = p.replace;
        runRegex();
        playClick();
      });
    });

    document.getElementById('btn-copy-regex-replace').addEventListener('click', () => {
      copyText(replaceOutput.value, 'Replaced text copied');
    });

    document.getElementById('btn-regex-clear').addEventListener('click', () => {
      patternInput.value = '';
      testInput.value = '';
      replaceInput.value = '';
      runRegex();
      playClick(420);
    });

    patternInput.addEventListener('input', runRegex);
    testInput.addEventListener('input', runRegex);
    replaceInput.addEventListener('input', runRegex);
    runRegex();
  }

  // ------------------------------------------------------------------------
  // 6. Workbench 4: Visual Text / JSON Diff Checker (Pure-JS LCS)
  // ------------------------------------------------------------------------
  function initDiffChecker() {
    const leftArea = document.getElementById('diff-left');
    const rightArea = document.getElementById('diff-right');
    const diffOutput = document.getElementById('diff-output');
    const diffChangePos = document.getElementById('diff-change-pos');
    const btnDiffPrev = document.getElementById('btn-diff-prev');
    const btnDiffNext = document.getElementById('btn-diff-next');
    const diffSideRail = document.getElementById('diff-side-rail');
    const diffRailMarkers = document.getElementById('diff-rail-markers');
    const diffRailThumb = document.getElementById('diff-rail-thumb');
    let diffMode = 'side'; // 'side' | 'unified'
    let diffHunks = [];
    let activeHunkIdx = -1;

    function syncDiffRailThumb() {
      if (!diffOutput || !diffSideRail || !diffRailThumb) return;
      const scrollH = diffOutput.scrollHeight;
      const clientH = diffOutput.clientHeight;
      const railH = diffSideRail.clientHeight;
      if (railH <= 0 || scrollH <= 0) return;

      if (scrollH <= clientH + 1) {
        diffRailThumb.style.top = '0px';
        diffRailThumb.style.height = railH + 'px';
        diffSideRail.setAttribute('aria-valuenow', '0');
        return;
      }

      const thumbH = Math.max(22, Math.round((clientH / scrollH) * railH));
      const maxScroll = scrollH - clientH;
      const maxTop = Math.max(0, railH - thumbH);
      const ratio = Math.min(1, Math.max(0, diffOutput.scrollTop / maxScroll));
      diffRailThumb.style.height = thumbH + 'px';
      diffRailThumb.style.top = Math.round(ratio * maxTop) + 'px';
      diffSideRail.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
    }

    function updateDiffNavUI() {
      const total = diffHunks.length;
      if (diffChangePos) {
        if (total === 0) {
          diffChangePos.textContent = '0 changes';
        } else if (activeHunkIdx >= 0 && activeHunkIdx < total) {
          diffChangePos.textContent = `Change ${activeHunkIdx + 1} / ${total}`;
        } else {
          diffChangePos.textContent = `${total} change${total === 1 ? '' : 's'}`;
        }
      }
      if (btnDiffPrev) btnDiffPrev.disabled = total === 0;
      if (btnDiffNext) btnDiffNext.disabled = total === 0;
    }

    function renderDiffRailMarkers(totalRows) {
      if (!diffRailMarkers) return;
      if (!totalRows || diffHunks.length === 0) {
        diffRailMarkers.innerHTML = '';
        return;
      }
      diffRailMarkers.innerHTML = diffHunks.map(h => {
        const topPct = (h.startRowIdx / totalRows) * 100;
        const heightPct = Math.max(2.5, ((h.endRowIdx - h.startRowIdx + 1) / totalRows) * 100);
        const cls = h.type === 'add' ? 'is-add' : h.type === 'del' ? 'is-del' : 'is-mod';
        const activeCls = h.index === activeHunkIdx ? ' is-active' : '';
        return `<div class="diff-marker ${cls}${activeCls}" data-hunk="${h.index}" style="top:${topPct.toFixed(2)}%;height:${heightPct.toFixed(2)}%;" title="Change ${h.index + 1} (${h.type}) — click to jump"></div>`;
      }).join('');
    }

    function goToHunk(idx, shouldPlaySound = true) {
      const total = diffHunks.length;
      if (total === 0) {
        showToast('No changes to navigate');
        return;
      }
      const wrapped = ((idx % total) + total) % total;
      const prevIdx = activeHunkIdx;
      activeHunkIdx = wrapped;

      diffOutput.querySelectorAll('tr.is-active-hunk').forEach(r => r.classList.remove('is-active-hunk'));
      const targetRows = diffOutput.querySelectorAll(`tr[data-hunk="${wrapped}"]`);
      targetRows.forEach(r => r.classList.add('is-active-hunk'));

      if (diffRailMarkers) {
        diffRailMarkers.querySelectorAll('.diff-marker.is-active').forEach(m => m.classList.remove('is-active'));
        const activeMarker = diffRailMarkers.querySelector(`.diff-marker[data-hunk="${wrapped}"]`);
        if (activeMarker) activeMarker.classList.add('is-active');
      }

      if (targetRows.length > 0) {
        const firstRow = targetRows[0];
        const outRect = diffOutput.getBoundingClientRect();
        const rowRect = firstRow.getBoundingClientRect();
        const relTop = rowRect.top - outRect.top + diffOutput.scrollTop;
        const targetTop = relTop - (diffOutput.clientHeight / 2) + (firstRow.offsetHeight / 2);
        diffOutput.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
      }

      updateDiffNavUI();
      if (shouldPlaySound) {
        playClick(prevIdx > wrapped && !(prevIdx === total - 1 && wrapped === 0) ? 480 : 640);
      }
    }

    function stepDiffHunk(delta) {
      if (diffHunks.length === 0) {
        showToast('No changes to navigate');
        return;
      }
      if (activeHunkIdx === -1) {
        goToHunk(delta > 0 ? 0 : diffHunks.length - 1, true);
      } else {
        goToHunk(activeHunkIdx + delta, true);
      }
    }

    syncDiffRailOnShow = syncDiffRailThumb;
    stepDiffHunkGlobal = stepDiffHunk;

    function computeLineDiff(aLines, bLines) {
      const m = aLines.length;
      const n = bLines.length;
      // Guard very large inputs with fast prefix/suffix trim + DP
      let start = 0;
      while (start < m && start < n && aLines[start] === bLines[start]) start++;
      let endA = m - 1;
      let endB = n - 1;
      while (endA >= start && endB >= start && aLines[endA] === bLines[endB]) {
        endA--;
        endB--;
      }

      const ops = [];
      for (let i = 0; i < start; i++) {
        ops.push({ type: 'eq', lineA: i + 1, lineB: i + 1, text: aLines[i] });
      }

      const subA = aLines.slice(start, endA + 1);
      const subB = bLines.slice(start, endB + 1);
      const sm = subA.length;
      const sn = subB.length;

      if (sm * sn <= 250000) {
        const dp = Array.from({ length: sm + 1 }, () => new Int32Array(sn + 1));
        for (let i = sm - 1; i >= 0; i--) {
          for (let j = sn - 1; j >= 0; j--) {
            if (subA[i] === subB[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
            else dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
          }
        }
        let i = 0;
        let j = 0;
        while (i < sm && j < sn) {
          if (subA[i] === subB[j]) {
            ops.push({ type: 'eq', lineA: start + i + 1, lineB: start + j + 1, text: subA[i] });
            i++; j++;
          } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            ops.push({ type: 'del', lineA: start + i + 1, lineB: null, text: subA[i] });
            i++;
          } else {
            ops.push({ type: 'add', lineA: null, lineB: start + j + 1, text: subB[j] });
            j++;
          }
        }
        while (i < sm) {
          ops.push({ type: 'del', lineA: start + i + 1, lineB: null, text: subA[i] });
          i++;
        }
        while (j < sn) {
          ops.push({ type: 'add', lineA: null, lineB: start + j + 1, text: subB[j] });
          j++;
        }
      } else {
        subA.forEach((line, idx) => ops.push({ type: 'del', lineA: start + idx + 1, lineB: null, text: line }));
        subB.forEach((line, idx) => ops.push({ type: 'add', lineA: null, lineB: start + idx + 1, text: line }));
      }

      for (let k = endA + 1, kb = endB + 1; k < m; k++, kb++) {
        ops.push({ type: 'eq', lineA: k + 1, lineB: kb + 1, text: aLines[k] });
      }
      return ops;
    }

    function renderDiff() {
      const aLines = leftArea.value.split(/\r?\n/);
      const bLines = rightArea.value.split(/\r?\n/);
      diffHunks = [];
      activeHunkIdx = -1;

      if (!leftArea.value && !rightArea.value) {
        diffOutput.innerHTML = '<div style="padding: 16px; color: var(--ink-subtle);">Paste original and modified text or JSON above to see visual diff.</div>';
        setStatus('diff-added-count', '+0 added', 'success');
        setStatus('diff-removed-count', '-0 removed', 'error');
        setStatus('diff-unchanged-count', '0 unchanged');
        renderDiffRailMarkers(0);
        updateDiffNavUI();
        requestAnimationFrame(syncDiffRailThumb);
        return;
      }

      const ops = computeLineDiff(aLines, bLines);
      let added = 0;
      let removed = 0;
      let unchanged = 0;
      ops.forEach(o => {
        if (o.type === 'add') added++;
        else if (o.type === 'del') removed++;
        else unchanged++;
      });

      setStatus('diff-added-count', `+${added} added`, 'success');
      setStatus('diff-removed-count', `-${removed} removed`, 'error');
      setStatus('diff-unchanged-count', `${unchanged} unchanged`);

      let totalRows = 0;

      if (diffMode === 'unified') {
        const rows = [];
        let idx = 0;
        while (idx < ops.length) {
          const o = ops[idx];
          if (o.type === 'eq') {
            rows.push(`<tr>
              <td class="diff-ln">${o.lineA ?? ''}</td>
              <td class="diff-ln">${o.lineB ?? ''}</td>
              <td class="diff-sign"> </td>
              <td>${escapeHtml(o.text)}</td>
            </tr>`);
            idx++;
          } else {
            const hunkIdx = diffHunks.length;
            const startRowIdx = rows.length;
            let hasAdd = false;
            let hasDel = false;
            while (idx < ops.length && ops[idx].type !== 'eq') {
              const cur = ops[idx];
              if (cur.type === 'add') hasAdd = true;
              else hasDel = true;
              const cls = cur.type === 'add' ? 'diff-row-add' : 'diff-row-del';
              const sign = cur.type === 'add' ? '+' : '-';
              rows.push(`<tr class="${cls}" data-hunk="${hunkIdx}">
                <td class="diff-ln">${cur.lineA ?? ''}</td>
                <td class="diff-ln">${cur.lineB ?? ''}</td>
                <td class="diff-sign">${sign}</td>
                <td>${escapeHtml(cur.text)}</td>
              </tr>`);
              idx++;
            }
            diffHunks.push({
              index: hunkIdx,
              startRowIdx,
              endRowIdx: rows.length - 1,
              type: hasAdd && hasDel ? 'mod' : hasAdd ? 'add' : 'del'
            });
          }
        }
        totalRows = rows.length;
        diffOutput.innerHTML = `<table class="diff-table"><tbody>${rows.join('')}</tbody></table>`;
      } else {
        // Pair adjacent dels and adds for clean side-by-side layout with hunk indexing
        const rows = [];
        let idx = 0;
        while (idx < ops.length) {
          if (ops[idx].type === 'eq') {
            const eq = ops[idx];
            rows.push(`<tr>
              <td class="diff-ln">${eq.lineA}</td>
              <td style="width: 50%; border-right: 1px solid var(--border);">${escapeHtml(eq.text)}</td>
              <td class="diff-ln">${eq.lineB}</td>
              <td style="width: 50%;">${escapeHtml(eq.text)}</td>
            </tr>`);
            idx++;
          } else {
            const dels = [];
            const adds = [];
            while (idx < ops.length && ops[idx].type !== 'eq') {
              if (ops[idx].type === 'del') dels.push(ops[idx]);
              else adds.push(ops[idx]);
              idx++;
            }
            const hunkIdx = diffHunks.length;
            const startRowIdx = rows.length;
            const hunkType = dels.length > 0 && adds.length > 0 ? 'mod' : adds.length > 0 ? 'add' : 'del';
            const max = Math.max(dels.length, adds.length);
            for (let k = 0; k < max; k++) {
              const left = dels[k] || null;
              const right = adds[k] || null;
              const lCls = left && left.type === 'del' ? 'diff-row-del' : '';
              const rCls = right && right.type === 'add' ? 'diff-row-add' : '';
              const lLn = left ? left.lineA : '';
              const rLn = right ? right.lineB : '';
              const lTxt = left ? escapeHtml(left.text) : '';
              const rTxt = right ? escapeHtml(right.text) : '';
              rows.push(`<tr data-hunk="${hunkIdx}">
                <td class="diff-ln">${lLn}</td>
                <td class="${lCls}" style="width: 50%; border-right: 1px solid var(--border);">${lTxt}</td>
                <td class="diff-ln">${rLn}</td>
                <td class="${rCls}" style="width: 50%;">${rTxt}</td>
              </tr>`);
            }
            diffHunks.push({
              index: hunkIdx,
              startRowIdx,
              endRowIdx: rows.length - 1,
              type: hunkType
            });
          }
        }
        totalRows = rows.length;
        diffOutput.innerHTML = `<table class="diff-table"><tbody>${rows.join('')}</tbody></table>`;
      }

      if (diffHunks.length > 0) activeHunkIdx = 0;
      renderDiffRailMarkers(totalRows);
      if (activeHunkIdx === 0) {
        diffOutput.querySelectorAll('tr[data-hunk="0"]').forEach(r => r.classList.add('is-active-hunk'));
      }
      updateDiffNavUI();
      requestAnimationFrame(syncDiffRailThumb);
    }

    document.getElementById('btn-diff-format-json').addEventListener('click', () => {
      let formattedCount = 0;
      try {
        if (leftArea.value.trim()) {
          leftArea.value = JSON.stringify(JSON.parse(leftArea.value), null, 2);
          formattedCount++;
        }
      } catch (e) {
        showToast('Original (A) is not valid JSON', true);
        return;
      }
      try {
        if (rightArea.value.trim()) {
          rightArea.value = JSON.stringify(JSON.parse(rightArea.value), null, 2);
          formattedCount++;
        }
      } catch (e) {
        showToast('Modified (B) is not valid JSON', true);
        return;
      }
      renderDiff();
      if (formattedCount) {
        playClick();
        showToast('Formatted JSON payloads for diff');
      }
    });

    document.getElementById('btn-diff-swap').addEventListener('click', () => {
      const tmp = leftArea.value;
      leftArea.value = rightArea.value;
      rightArea.value = tmp;
      renderDiff();
      playClick();
    });

    document.getElementById('btn-diff-sample').addEventListener('click', () => {
      leftArea.value = JSON.stringify({
        service: 'payments-gateway',
        version: '2.4.0',
        region: 'us-east-1',
        retries: 3,
        timeoutMs: 2500,
        circuitBreaker: { enabled: false, threshold: 5 },
        logging: { level: 'info', format: 'text', redactPII: true },
        cache: { driver: 'memory', ttlSeconds: 300, maxEntries: 5000 },
        rateLimit: { enabled: false, requestsPerMin: 600 },
        features: ['cards', 'upi', 'webhooks'],
        telemetry: { metrics: false, tracingSampleRate: 0.1 }
      }, null, 2);
      rightArea.value = JSON.stringify({
        service: 'payments-gateway',
        version: '2.5.1',
        region: 'us-east-1',
        retries: 5,
        timeoutMs: 2500,
        circuitBreaker: { enabled: true, threshold: 3, cooldownMs: 15000 },
        logging: { level: 'warn', format: 'json', redactPII: true },
        cache: { driver: 'memory', ttlSeconds: 300, maxEntries: 10000 },
        rateLimit: { enabled: true, requestsPerMin: 1200 },
        features: ['cards', 'upi', 'sepa', 'webhooks'],
        telemetry: { metrics: true, tracingSampleRate: 0.25 }
      }, null, 2);
      renderDiff();
      playClick();
    });

    document.getElementById('btn-diff-clear').addEventListener('click', () => {
      leftArea.value = '';
      rightArea.value = '';
      renderDiff();
      playClick(420);
    });

    if (btnDiffPrev) btnDiffPrev.addEventListener('click', () => stepDiffHunk(-1));
    if (btnDiffNext) btnDiffNext.addEventListener('click', () => stepDiffHunk(1));

    if (diffOutput) diffOutput.addEventListener('scroll', syncDiffRailThumb);
    window.addEventListener('resize', syncDiffRailThumb);

    if (diffSideRail) {
      let isScrubbing = false;
      function scrubRail(clientY) {
        const rect = diffSideRail.getBoundingClientRect();
        if (rect.height <= 0) return;
        const ratio = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
        const maxScroll = Math.max(0, diffOutput.scrollHeight - diffOutput.clientHeight);
        diffOutput.scrollTop = ratio * maxScroll;
        syncDiffRailThumb();
      }
      diffSideRail.addEventListener('pointerdown', (e) => {
        const marker = e.target.closest('.diff-marker');
        if (marker) {
          e.stopPropagation();
          goToHunk(Number(marker.dataset.hunk), true);
          return;
        }
        isScrubbing = true;
        if (diffSideRail.setPointerCapture) diffSideRail.setPointerCapture(e.pointerId);
        scrubRail(e.clientY);
      });
      diffSideRail.addEventListener('pointermove', (e) => {
        if (isScrubbing) scrubRail(e.clientY);
      });
      const stopScrub = () => { isScrubbing = false; };
      diffSideRail.addEventListener('pointerup', stopScrub);
      diffSideRail.addEventListener('pointercancel', stopScrub);
      diffSideRail.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          stepDiffHunk(1);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          stepDiffHunk(-1);
        }
      });
    }

    const btnSide = document.getElementById('btn-diff-side');
    const btnUni = document.getElementById('btn-diff-unified');
    btnSide.addEventListener('click', () => {
      diffMode = 'side';
      btnSide.classList.add('active');
      btnUni.classList.remove('active');
      renderDiff();
      playClick();
    });
    btnUni.addEventListener('click', () => {
      diffMode = 'unified';
      btnUni.classList.add('active');
      btnSide.classList.remove('active');
      renderDiff();
      playClick();
    });

    leftArea.addEventListener('input', renderDiff);
    rightArea.addEventListener('input', renderDiff);
    renderDiff();
  }

  // ------------------------------------------------------------------------
  // 7. Workbench 5: Cron Expression Lab
  // ------------------------------------------------------------------------
  function initCronLab() {
    const cronInput = document.getElementById('cron-input');
    const humanEl = document.getElementById('cron-human');
    const nextRunsEl = document.getElementById('cron-next-runs');

    const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
    const DAYS = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };
    const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const MONTH_NAMES = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    function parseField(token, min, max, aliasMap = null, isDow = false) {
      const set = new Set();
      const parts = token.split(',');
      for (const rawPart of parts) {
        const part = rawPart.trim().toLowerCase();
        if (!part) return null;
        const [rangePart, stepStr] = part.split('/');
        const step = stepStr !== undefined ? parseInt(stepStr, 10) : 1;
        if (isNaN(step) || step < 1) return null;

        let start = min;
        let end = max;
        if (rangePart !== '*') {
          const bounds = rangePart.split('-');
          if (bounds.length > 2) return null;
          const mapVal = (v) => {
            if (aliasMap && aliasMap[v] !== undefined) return aliasMap[v];
            if (!/^\d+$/.test(v)) return NaN;
            let n = parseInt(v, 10);
            if (isDow && n === 7) n = 0;
            return n;
          };
          start = mapVal(bounds[0]);
          end = bounds.length === 2 ? mapVal(bounds[1]) : (stepStr !== undefined ? max : start);
          if (isNaN(start) || isNaN(end) || start < min || end > max || start > end) return null;
        }
        for (let v = start; v <= end; v += step) {
          set.add(isDow && v === 7 ? 0 : v);
        }
      }
      return set;
    }

    function describeField(token, unit, names = null) {
      if (token === '*') return `every ${unit}`;
      if (token.startsWith('*/')) return `every ${token.slice(2)} ${unit}s`;
      if (/^\d+-\d+$/.test(token)) {
        const [a, b] = token.split('-').map(Number);
        if (names) return `${names[a] || a} through ${names[b] || b}`;
        return `${unit}s ${a} through ${b}`;
      }
      if (/^\d+(,\d+)*$/.test(token) && names) {
        return token.split(',').map(n => names[Number(n)] || n).join(', ');
      }
      return `${unit} ${token}`;
    }

    function parseCron() {
      const raw = cronInput.value.trim();
      const parts = raw.split(/\s+/);
      const ids = ['cron-f-min', 'cron-f-hour', 'cron-f-dom', 'cron-f-mon', 'cron-f-dow'];
      ids.forEach((id, i) => {
        document.getElementById(id).textContent = parts[i] || '—';
      });

      if (parts.length !== 5) {
        setStatus('cron-status', 'Expected 5 fields', 'error');
        humanEl.textContent = 'Enter a valid 5-field cron expression: minute hour day-of-month month day-of-week';
        nextRunsEl.innerHTML = '';
        return;
      }

      const [minTok, hrTok, domTok, monTok, dowTok] = parts;
      const mins = parseField(minTok, 0, 59);
      const hrs = parseField(hrTok, 0, 23);
      const doms = parseField(domTok, 1, 31);
      const mons = parseField(monTok, 1, 12, MONTHS);
      const dows = parseField(dowTok, 0, 6, DAYS, true);

      if (!mins || !hrs || !doms || !mons || !dows) {
        setStatus('cron-status', 'Invalid syntax', 'error');
        humanEl.textContent = 'One or more cron fields contain invalid numbers or ranges.';
        nextRunsEl.innerHTML = '';
        return;
      }

      setStatus('cron-status', 'Valid Cron', 'success');

      // Build human-readable phrase
      let timePhrase = '';
      if (minTok === '*' && hrTok === '*') timePhrase = 'Every minute';
      else if (minTok.startsWith('*/') && hrTok === '*') timePhrase = `Every ${minTok.slice(2)} minutes`;
      else if (/^\d+$/.test(minTok) && /^\d+$/.test(hrTok)) {
        timePhrase = `At ${String(hrTok).padStart(2, '0')}:${String(minTok).padStart(2, '0')}`;
      } else if (/^\d+$/.test(minTok) && hrTok === '*') {
        timePhrase = `At minute ${minTok} past every hour`;
      } else {
        timePhrase = `${describeField(minTok, 'minute')}, during ${describeField(hrTok, 'hour')}`;
      }

      const clauses = [timePhrase];
      if (domTok !== '*') clauses.push(`on day ${domTok} of the month`);
      if (monTok !== '*') clauses.push(`in ${describeField(monTok, 'month', MONTH_NAMES)}`);
      if (dowTok !== '*') clauses.push(`on ${describeField(dowTok, 'day', DAY_NAMES)}`);
      humanEl.textContent = clauses.join(', ');

      // Compute next 5 runs (scan minute-by-minute up to 366 days max)
      const runs = [];
      const cursor = new Date();
      cursor.setSeconds(0, 0);
      cursor.setMinutes(cursor.getMinutes() + 1);
      const limit = 527040; // ~1 year of minutes
      const domStar = domTok === '*';
      const dowStar = dowTok === '*';

      for (let step = 0; step < limit && runs.length < 5; step++) {
        const m = cursor.getMinutes();
        const h = cursor.getHours();
        const dom = cursor.getDate();
        const mon = cursor.getMonth() + 1;
        const dow = cursor.getDay();

        const dayMatch = (!domStar && !dowStar)
          ? (doms.has(dom) || dows.has(dow))
          : (doms.has(dom) && dows.has(dow));

        if (mins.has(m) && hrs.has(h) && mons.has(mon) && dayMatch) {
          runs.push(new Date(cursor.getTime()));
        }
        cursor.setMinutes(cursor.getMinutes() + 1);
      }

      if (runs.length === 0) {
        nextRunsEl.innerHTML = '<li>No matching runs found within the next 366 days.</li>';
      } else {
        const nowMs = Date.now();
        nextRunsEl.innerHTML = runs.map((d, idx) => `<li>
          <span>#${idx + 1} &bull; ${escapeHtml(d.toLocaleString())}</span>
          <span style="color: var(--ink-muted);">${escapeHtml(d.toISOString())} (${escapeHtml(formatRelativeTime(d.getTime(), nowMs))})</span>
        </li>`).join('');
      }
    }

    document.querySelectorAll('[data-cron]').forEach(btn => {
      btn.addEventListener('click', () => {
        cronInput.value = btn.dataset.cron;
        parseCron();
        playClick();
      });
    });

    document.getElementById('btn-cron-clear').addEventListener('click', () => {
      cronInput.value = '';
      parseCron();
      playClick(420);
    });

    cronInput.addEventListener('input', parseCron);
    parseCron();
  }

  // ------------------------------------------------------------------------
  // 8. Workbench 6: Epoch & Timestamp Converter
  // ------------------------------------------------------------------------
  function initEpochConverter() {
    const liveSecEl = document.getElementById('live-epoch-sec');
    const liveMsEl = document.getElementById('live-epoch-ms');
    const btnPause = document.getElementById('btn-epoch-pause');
    const epochInput = document.getElementById('epoch-input');
    const unitSelect = document.getElementById('epoch-unit-select');
    const dateInput = document.getElementById('epoch-date-input');
    const timeInput = document.getElementById('epoch-time-input');
    const tzMode = document.getElementById('epoch-tz-mode');
    let paused = false;

    function tickClock() {
      if (paused) return;
      const now = Date.now();
      liveSecEl.textContent = Math.floor(now / 1000);
      liveMsEl.textContent = now;
    }

    setInterval(tickClock, 100);
    tickClock();

    btnPause.addEventListener('click', () => {
      paused = !paused;
      btnPause.innerHTML = paused
        ? '<i class="fa-solid fa-play"></i> Resume Clock'
        : '<i class="fa-solid fa-pause"></i> Pause Clock';
      setStatus('epoch-status', paused ? 'Paused' : 'Live', paused ? 'warn' : 'success');
      playClick();
    });

    document.getElementById('btn-copy-epoch-sec').addEventListener('click', () => copyText(liveSecEl.textContent, 'Unix seconds copied'));
    document.getElementById('btn-copy-epoch-ms').addEventListener('click', () => copyText(liveMsEl.textContent, 'Unix milliseconds copied'));

    function writeOutputs(dateObj) {
      if (!dateObj || isNaN(dateObj.getTime())) {
        ['out-epoch-sec', 'out-epoch-ms', 'out-epoch-iso', 'out-epoch-utc', 'out-epoch-local', 'out-epoch-relative']
          .forEach(id => { document.getElementById(id).textContent = 'Invalid'; });
        return;
      }
      const ms = dateObj.getTime();
      document.getElementById('out-epoch-sec').textContent = Math.floor(ms / 1000);
      document.getElementById('out-epoch-ms').textContent = ms;
      document.getElementById('out-epoch-iso').textContent = dateObj.toISOString();
      document.getElementById('out-epoch-utc').textContent = dateObj.toUTCString();
      document.getElementById('out-epoch-local').textContent = dateObj.toLocaleString();
      document.getElementById('out-epoch-relative').textContent = formatRelativeTime(ms);
    }

    function syncDatePickersFromDate(d) {
      const pad2 = n => String(n).padStart(2, '0');
      if (tzMode.value === 'utc') {
        dateInput.value = `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
        timeInput.value = `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`;
      } else {
        dateInput.value = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        timeInput.value = `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
      }
    }

    function convertFromInput(syncPickers = true) {
      const raw = epochInput.value.trim();
      if (!raw) return;
      let d = null;
      if (/^-?\d+(\.\d+)?$/.test(raw)) {
        const num = Number(raw);
        let ms = num;
        if (unitSelect.value === 's') ms = num * 1000;
        else if (unitSelect.value === 'ms') ms = num;
        else ms = Math.abs(num) >= 1e12 ? num : num * 1000;
        d = new Date(ms);
      } else {
        d = new Date(raw);
      }
      writeOutputs(d);
      if (syncPickers && !isNaN(d.getTime())) syncDatePickersFromDate(d);
    }

    function convertFromPickers() {
      if (!dateInput.value) return;
      const tVal = timeInput.value || '00:00:00';
      const isoBase = `${dateInput.value}T${tVal.length === 5 ? tVal + ':00' : tVal}`;
      const d = tzMode.value === 'utc' ? new Date(`${isoBase}Z`) : new Date(isoBase);
      if (!isNaN(d.getTime())) {
        epochInput.value = Math.floor(d.getTime() / 1000);
        writeOutputs(d);
      }
    }

    function setNow() {
      const now = new Date();
      epochInput.value = Math.floor(now.getTime() / 1000);
      writeOutputs(now);
      syncDatePickersFromDate(now);
    }

    document.getElementById('btn-epoch-now').addEventListener('click', () => {
      setNow();
      playClick();
    });

    epochInput.addEventListener('input', () => convertFromInput(true));
    unitSelect.addEventListener('change', () => convertFromInput(true));
    dateInput.addEventListener('change', convertFromPickers);
    timeInput.addEventListener('change', convertFromPickers);
    tzMode.addEventListener('change', convertFromPickers);

    setNow();
  }

  // ------------------------------------------------------------------------
  // 9. Workbench 7: Base64 & URL Codec
  // ------------------------------------------------------------------------
  function initCodecStudio() {
    const b64Input = document.getElementById('b64-input');
    const b64Output = document.getElementById('b64-output');
    const urlSafeChk = document.getElementById('b64-urlsafe');
    const liveChk = document.getElementById('b64-live');

    function encodeUtf8Base64(text, urlSafe) {
      let encoded;
      if (typeof TextEncoder !== 'undefined') {
        const bytes = new TextEncoder().encode(text);
        let bin = '';
        bytes.forEach(b => { bin += String.fromCharCode(b); });
        encoded = btoa(bin);
      } else {
        encoded = btoa(unescape(encodeURIComponent(text)));
      }
      if (urlSafe) encoded = encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      return encoded;
    }

    function decodeUtf8Base64(b64) {
      let clean = b64.trim().replace(/-/g, '+').replace(/_/g, '/');
      while (clean.length % 4) clean += '=';
      const bin = atob(clean);
      if (typeof TextDecoder !== 'undefined') {
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new TextDecoder().decode(bytes);
      }
      return decodeURIComponent(escape(bin));
    }

    function runEncode() {
      try {
        if (!b64Input.value) { b64Output.value = ''; setStatus('codec-status', 'Ready'); return; }
        b64Output.value = encodeUtf8Base64(b64Input.value, urlSafeChk.checked);
        setStatus('codec-status', 'Base64 Encoded', 'success');
      } catch (e) {
        b64Output.value = e.message;
        setStatus('codec-status', 'Encode Error', 'error');
      }
    }

    function runDecode() {
      try {
        if (!b64Input.value.trim()) { b64Output.value = ''; setStatus('codec-status', 'Ready'); return; }
        b64Output.value = decodeUtf8Base64(b64Input.value);
        setStatus('codec-status', 'Base64 Decoded', 'success');
      } catch (e) {
        b64Output.value = 'Invalid Base64 string';
        setStatus('codec-status', 'Invalid Base64', 'error');
      }
    }

    document.getElementById('btn-b64-encode').addEventListener('click', () => { runEncode(); playClick(); });
    document.getElementById('btn-b64-decode').addEventListener('click', () => { runDecode(); playClick(); });
    document.getElementById('btn-b64-swap').addEventListener('click', () => {
      const tmp = b64Input.value;
      b64Input.value = b64Output.value;
      b64Output.value = tmp;
      playClick();
    });
    document.getElementById('btn-b64-copy').addEventListener('click', () => copyText(b64Output.value, 'Base64 output copied'));
    document.getElementById('btn-b64-clear').addEventListener('click', () => {
      b64Input.value = '';
      b64Output.value = '';
      setStatus('codec-status', 'Ready');
      playClick(420);
    });

    b64Input.addEventListener('input', () => {
      if (liveChk.checked) runEncode();
    });
    urlSafeChk.addEventListener('change', () => {
      if (liveChk.checked && b64Input.value) runEncode();
    });

    // File / Image -> Base64 Data URI dropzone
    const dropzone = document.getElementById('b64-dropzone');
    const fileInput = document.getElementById('b64-file-input');
    const fileMeta = document.getElementById('b64-file-meta');
    const imgPreview = document.getElementById('b64-img-preview');
    const dataUriOut = document.getElementById('b64-datauri-output');

    function handleDataUriFile(file) {
      if (!file) return;
      fileMeta.textContent = `${file.name} (${formatBytes(file.size)})`;
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        dataUriOut.value = result;
        if (file.type && file.type.startsWith('image/')) {
          imgPreview.src = result;
          imgPreview.style.display = 'block';
        } else {
          imgPreview.style.display = 'none';
        }
        setStatus('codec-status', 'Data URI Ready', 'success');
        playClick();
      };
      reader.readAsDataURL(file);
    }

    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
    });
    fileInput.addEventListener('change', () => handleDataUriFile(fileInput.files[0]));
    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      handleDataUriFile(e.dataTransfer.files[0]);
    });
    document.getElementById('btn-copy-datauri').addEventListener('click', () => copyText(dataUriOut.value, 'Data URI copied'));

    // URL Codec & Query Parameter Inspector
    const urlInput = document.getElementById('url-input');
    const urlOutput = document.getElementById('url-output');
    const urlBaseInput = document.getElementById('url-base-input');
    const paramsList = document.getElementById('url-params-list');

    function renderParamRow(key = '', val = '') {
      const row = document.createElement('div');
      row.className = 'param-row';
      row.innerHTML = `
        <input class="field-input param-key" type="text" placeholder="key" value="${escapeHtml(key)}">
        <input class="field-input param-val" type="text" placeholder="value" value="${escapeHtml(val)}">
        <button class="btn-tactile btn-sm btn-danger-ghost param-del" type="button" title="Remove param"><i class="fa-solid fa-trash"></i></button>
      `;
      row.querySelector('.param-key').addEventListener('input', rebuildUrlFromParams);
      row.querySelector('.param-val').addEventListener('input', rebuildUrlFromParams);
      row.querySelector('.param-del').addEventListener('click', () => {
        row.remove();
        rebuildUrlFromParams();
        playClick(420);
      });
      paramsList.appendChild(row);
    }

    function parseUrlIntoParams(rawUrl) {
      paramsList.innerHTML = '';
      if (!rawUrl.trim()) {
        urlBaseInput.value = '';
        return;
      }
      try {
        const u = new URL(rawUrl.trim());
        urlBaseInput.value = `${u.origin}${u.pathname}`;
        u.searchParams.forEach((v, k) => renderParamRow(k, v));
      } catch (e) {
        // Fallback for relative or query-only strings
        const qIdx = rawUrl.indexOf('?');
        if (qIdx >= 0) {
          urlBaseInput.value = rawUrl.slice(0, qIdx);
          const sp = new URLSearchParams(rawUrl.slice(qIdx + 1));
          sp.forEach((v, k) => renderParamRow(k, v));
        } else {
          urlBaseInput.value = rawUrl.trim();
        }
      }
    }

    function rebuildUrlFromParams() {
      const base = urlBaseInput.value.trim();
      const sp = new URLSearchParams();
      paramsList.querySelectorAll('.param-row').forEach(row => {
        const k = row.querySelector('.param-key').value;
        const v = row.querySelector('.param-val').value;
        if (k !== '') sp.append(k, v);
      });
      const qs = sp.toString();
      const full = qs ? `${base}?${qs}` : base;
      urlInput.value = full;
      urlOutput.value = full;
    }

    document.getElementById('btn-url-encode').addEventListener('click', () => {
      urlOutput.value = encodeURIComponent(urlInput.value);
      setStatus('codec-status', 'URL Encoded', 'success');
      playClick();
    });
    document.getElementById('btn-url-decode').addEventListener('click', () => {
      try {
        urlOutput.value = decodeURIComponent(urlInput.value);
        setStatus('codec-status', 'URL Decoded', 'success');
      } catch (e) {
        urlOutput.value = 'Malformed URI sequence';
        setStatus('codec-status', 'URL Error', 'error');
      }
      playClick();
    });
    document.getElementById('btn-url-copy').addEventListener('click', () => copyText(urlOutput.value, 'URL copied'));
    document.getElementById('btn-url-clear').addEventListener('click', () => {
      urlInput.value = '';
      urlOutput.value = '';
      urlBaseInput.value = '';
      paramsList.innerHTML = '';
      playClick(420);
    });

    document.getElementById('btn-add-url-param').addEventListener('click', () => {
      renderParamRow('', '');
      playClick();
    });

    urlInput.addEventListener('input', () => parseUrlIntoParams(urlInput.value));
    urlBaseInput.addEventListener('input', rebuildUrlFromParams);
  }

  // ------------------------------------------------------------------------
  // 10. Workbench 8: Crypto Hash, HMAC & ID Studio
  // ------------------------------------------------------------------------
  function initCryptoIdStudio() {
    const hashInput = document.getElementById('hash-input');
    const hmacSecret = document.getElementById('hmac-secret');
    const hashUpper = document.getElementById('hash-upper');
    const verifyInput = document.getElementById('hash-verify-input');
    const verifyBadge = document.getElementById('hash-verify-badge');
    const dropzone = document.getElementById('hash-dropzone');
    const fileInput = document.getElementById('hash-file-input');
    const fileMeta = document.getElementById('hash-file-meta');

    let lastFileWordArray = null;

    function formatDigest(str) {
      return hashUpper.checked ? str.toUpperCase() : str.toLowerCase();
    }

    function updateVerifier() {
      const target = verifyInput.value.trim().toLowerCase();
      const algs = [
        ['MD5', 'hash-row-md5', 'hash-out-md5'],
        ['SHA-1', 'hash-row-sha1', 'hash-out-sha1'],
        ['SHA-256', 'hash-row-sha256', 'hash-out-sha256'],
        ['SHA-512', 'hash-row-sha512', 'hash-out-sha512']
      ];
      algs.forEach(([, rowId]) => document.getElementById(rowId).classList.remove('matched'));

      if (!target) {
        verifyBadge.textContent = 'Waiting';
        verifyBadge.className = 'status-badge';
        return;
      }

      let matchedAlg = null;
      algs.forEach(([name, rowId, outId]) => {
        const val = document.getElementById(outId).textContent.trim().toLowerCase();
        if (val && val !== '—' && val === target) {
          document.getElementById(rowId).classList.add('matched');
          matchedAlg = name;
        }
      });

      if (matchedAlg) {
        verifyBadge.textContent = `MATCHES ${matchedAlg}`;
        verifyBadge.className = 'status-badge success';
      } else {
        verifyBadge.textContent = 'NO MATCH';
        verifyBadge.className = 'status-badge error';
      }
    }

    function computeHashes(sourceWordArray = null) {
      if (typeof CryptoJS === 'undefined') {
        setStatus('crypto-status', 'CryptoJS Missing', 'error');
        return;
      }
      const data = sourceWordArray || hashInput.value;
      if (!sourceWordArray && !data) {
        ['hash-out-md5', 'hash-out-sha1', 'hash-out-sha256', 'hash-out-sha512'].forEach(id => {
          document.getElementById(id).textContent = '—';
        });
        setStatus('crypto-status', 'Ready');
        updateVerifier();
        return;
      }

      const secret = hmacSecret.value;
      const md5 = secret ? CryptoJS.HmacMD5(data, secret) : CryptoJS.MD5(data);
      const sha1 = secret ? CryptoJS.HmacSHA1(data, secret) : CryptoJS.SHA1(data);
      const sha256 = secret ? CryptoJS.HmacSHA256(data, secret) : CryptoJS.SHA256(data);
      const sha512 = secret ? CryptoJS.HmacSHA512(data, secret) : CryptoJS.SHA512(data);

      document.getElementById('hash-out-md5').textContent = formatDigest(md5.toString());
      document.getElementById('hash-out-sha1').textContent = formatDigest(sha1.toString());
      document.getElementById('hash-out-sha256').textContent = formatDigest(sha256.toString());
      document.getElementById('hash-out-sha512').textContent = formatDigest(sha512.toString());

      setStatus('crypto-status', secret ? 'HMAC Computed' : (sourceWordArray ? 'File Hashed' : 'Hashed'), 'success');
      updateVerifier();
    }

    function hashLocalFile(file) {
      if (!file) return;
      fileMeta.textContent = `Hashing ${file.name} (${formatBytes(file.size)})...`;
      const reader = new FileReader();
      reader.onload = () => {
        const arrayBuf = reader.result;
        const wordArray = CryptoJS.lib.WordArray.create(new Uint8Array(arrayBuf));
        lastFileWordArray = wordArray;
        fileMeta.textContent = `${file.name} (${formatBytes(file.size)})`;
        computeHashes(wordArray);
        playClick();
      };
      reader.readAsArrayBuffer(file);
    }

    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
    });
    fileInput.addEventListener('change', () => hashLocalFile(fileInput.files[0]));
    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      hashLocalFile(e.dataTransfer.files[0]);
    });

    hashInput.addEventListener('input', () => {
      lastFileWordArray = null;
      computeHashes();
    });
    hmacSecret.addEventListener('input', () => computeHashes(lastFileWordArray));
    hashUpper.addEventListener('change', () => computeHashes(lastFileWordArray));
    verifyInput.addEventListener('input', updateVerifier);

    document.getElementById('btn-hash-sample').addEventListener('click', () => {
      lastFileWordArray = null;
      hashInput.value = 'corelume-client-side-integrity-check';
      computeHashes();
      playClick();
    });

    document.getElementById('btn-hash-clear').addEventListener('click', () => {
      lastFileWordArray = null;
      hashInput.value = '';
      hmacSecret.value = '';
      verifyInput.value = '';
      fileMeta.textContent = 'Uses FileReader + CryptoJS (works offline & file://)';
      computeHashes();
      playClick(420);
    });

    // ID Generator: UUID v4, UUID v7, ULID, NanoID
    const idType = document.getElementById('id-type');
    const idCount = document.getElementById('id-count');
    const nanoWrap = document.getElementById('nanoid-length-wrap');
    const nanoLen = document.getElementById('nanoid-length');
    const idUpper = document.getElementById('id-uppercase');
    const idNoHyphen = document.getElementById('id-no-hyphen');
    const idOutput = document.getElementById('id-output');

    function getRandomBytes(len) {
      const arr = new Uint8Array(len);
      if (window.crypto && window.crypto.getRandomValues) {
        window.crypto.getRandomValues(arr);
      } else {
        for (let i = 0; i < len; i++) arr[i] = Math.floor(Math.random() * 256);
      }
      return arr;
    }

    function genUuidV4() {
      if (window.crypto && typeof window.crypto.randomUUID === 'function') {
        return window.crypto.randomUUID();
      }
      const b = getRandomBytes(16);
      b[6] = (b[6] & 0x0f) | 0x40;
      b[8] = (b[8] & 0x3f) | 0x80;
      const hex = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }

    function genUuidV7() {
      const b = getRandomBytes(16);
      const ms = BigInt(Date.now());
      b[0] = Number((ms >> 40n) & 0xffn);
      b[1] = Number((ms >> 32n) & 0xffn);
      b[2] = Number((ms >> 24n) & 0xffn);
      b[3] = Number((ms >> 16n) & 0xffn);
      b[4] = Number((ms >> 8n) & 0xffn);
      b[5] = Number(ms & 0xffn);
      b[6] = (b[6] & 0x0f) | 0x70;
      b[8] = (b[8] & 0x3f) | 0x80;
      const hex = Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }

    const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    function genUlid() {
      let now = Date.now();
      let timeChars = '';
      for (let i = 9; i >= 0; i--) {
        timeChars = CROCKFORD[now % 32] + timeChars;
        now = Math.floor(now / 32);
      }
      const rand = getRandomBytes(16);
      let randChars = '';
      for (let i = 0; i < 16; i++) {
        randChars += CROCKFORD[rand[i] & 31];
      }
      return timeChars + randChars;
    }

    const NANO_ALPHA = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-';
    function genNanoId(length = 21) {
      const b = getRandomBytes(length);
      let out = '';
      for (let i = 0; i < length; i++) {
        out += NANO_ALPHA[b[i] & 63];
      }
      return out;
    }

    function generateIds() {
      let count = parseInt(idCount.value, 10);
      if (isNaN(count) || count < 1) count = 1;
      if (count > 100) count = 100;
      idCount.value = count;

      let nLen = parseInt(nanoLen.value, 10);
      if (isNaN(nLen) || nLen < 6) nLen = 21;
      if (nLen > 64) nLen = 64;

      const kind = idType.value;
      const list = [];
      for (let i = 0; i < count; i++) {
        let id = '';
        if (kind === 'uuidv4') id = genUuidV4();
        else if (kind === 'uuidv7') id = genUuidV7();
        else if (kind === 'ulid') id = genUlid();
        else id = genNanoId(nLen);

        if (idNoHyphen.checked && (kind === 'uuidv4' || kind === 'uuidv7')) {
          id = id.replace(/-/g, '');
        }
        if (idUpper.checked && kind !== 'nanoid') {
          id = id.toUpperCase();
        }
        list.push(id);
      }
      idOutput.value = list.join('\n');
      setStatus('id-status', `Generated ${count} ${kind.toUpperCase()}`, 'success');
      playClick();
    }

    idType.addEventListener('change', () => {
      nanoWrap.style.display = idType.value === 'nanoid' ? 'inline-flex' : 'none';
    });

    document.getElementById('btn-gen-ids').addEventListener('click', generateIds);
    document.getElementById('btn-copy-ids').addEventListener('click', () => copyText(idOutput.value, 'IDs copied'));
    document.getElementById('btn-clear-ids').addEventListener('click', () => {
      idOutput.value = '';
      setStatus('id-status', 'Ready');
      playClick(420);
    });

    // Global data-copy-target delegation for Epoch & Hash readouts
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-copy-target]');
      if (!btn) return;
      const target = document.getElementById(btn.dataset.copyTarget);
      if (!target) return;
      const val = target.value !== undefined ? target.value : target.textContent;
      if (!val || val === '—') {
        showToast('Nothing to copy', true);
        return;
      }
      copyText(val.trim(), 'Copied to clipboard');
    });
  }

  // ------------------------------------------------------------------------
  // 11. Smart Auto-Detect Quick Input Bar
  // ------------------------------------------------------------------------
  function initSmartDetector() {
    const input = document.getElementById('smart-detect-input');
    const badge = document.getElementById('smart-detect-badge');
    const btnOpen = document.getElementById('btn-smart-open');
    const btnClear = document.getElementById('btn-smart-clear');
    let detectedAction = null;

    function detectFormat(raw) {
      const val = raw.trim();
      if (!val) {
        badge.textContent = 'Waiting for input';
        badge.className = 'smart-detect-badge';
        btnOpen.disabled = true;
        btnOpen.innerHTML = '<i class="fa-solid fa-arrow-right-to-bracket"></i> Open in Workbench';
        detectedAction = null;
        return;
      }

      // 1. JWT (3 base64url segments)
      if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(val) && val.split('.').length === 3) {
        badge.textContent = 'Detected: JWT Token';
        badge.className = 'smart-detect-badge detected';
        btnOpen.disabled = false;
        btnOpen.innerHTML = '<i class="fa-solid fa-key"></i> Open in JWT Debugger';
        detectedAction = () => {
          switchWorkbench('jwt-debugger');
          const el = document.getElementById('jwt-input');
          el.value = val;
          el.dispatchEvent(new Event('input'));
        };
        return;
      }

      // 2. JSON
      if ((val.startsWith('{') && val.endsWith('}')) || (val.startsWith('[') && val.endsWith(']'))) {
        try {
          JSON.parse(val);
          badge.textContent = 'Detected: Valid JSON';
          badge.className = 'smart-detect-badge detected';
          btnOpen.disabled = false;
          btnOpen.innerHTML = '<i class="fa-solid fa-brackets-curly"></i> Open in JSON Studio';
          detectedAction = () => {
            switchWorkbench('json-studio');
            const el = document.getElementById('json-input');
            el.value = val;
            document.getElementById('btn-json-format-2').click();
          };
          return;
        } catch (e) {}
      }

      // 3. URL with query params or http(s)
      if (/^https?:\/\/\S+/i.test(val) || (val.includes('?') && val.includes('='))) {
        badge.textContent = 'Detected: URL / Query String';
        badge.className = 'smart-detect-badge detected';
        btnOpen.disabled = false;
        btnOpen.innerHTML = '<i class="fa-solid fa-link"></i> Open in Base64 & URL';
        detectedAction = () => {
          switchWorkbench('codec-studio');
          const el = document.getElementById('url-input');
          el.value = val;
          el.dispatchEvent(new Event('input'));
        };
        return;
      }

      // 4. 5-field Cron expression
      const cronParts = val.split(/\s+/);
      if (cronParts.length === 5 && cronParts.every(p => /^[\d*,\-/a-zA-Z]+$/.test(p)) && /[\d*]/.test(val)) {
        badge.textContent = 'Detected: 5-Field Cron';
        badge.className = 'smart-detect-badge detected';
        btnOpen.disabled = false;
        btnOpen.innerHTML = '<i class="fa-regular fa-clock"></i> Open in Cron Lab';
        detectedAction = () => {
          switchWorkbench('cron-lab');
          const el = document.getElementById('cron-input');
          el.value = val;
          el.dispatchEvent(new Event('input'));
        };
        return;
      }

      // 5. Unix Timestamp (10-13 digits)
      if (/^\d{9,13}$/.test(val)) {
        badge.textContent = val.length >= 12 ? 'Detected: Unix Epoch (ms)' : 'Detected: Unix Epoch (s)';
        badge.className = 'smart-detect-badge detected';
        btnOpen.disabled = false;
        btnOpen.innerHTML = '<i class="fa-solid fa-stopwatch"></i> Open in Epoch Converter';
        detectedAction = () => {
          switchWorkbench('epoch-converter');
          const el = document.getElementById('epoch-input');
          el.value = val;
          el.dispatchEvent(new Event('input'));
        };
        return;
      }

      badge.textContent = 'Unknown / Plain Text';
      badge.className = 'smart-detect-badge';
      btnOpen.disabled = false;
      btnOpen.innerHTML = '<i class="fa-solid fa-fingerprint"></i> Hash in Crypto Studio';
      detectedAction = () => {
        switchWorkbench('crypto-id-studio');
        const el = document.getElementById('hash-input');
        el.value = val;
        el.dispatchEvent(new Event('input'));
      };
    }

    input.addEventListener('input', () => detectFormat(input.value));
    btnOpen.addEventListener('click', () => {
      if (detectedAction) detectedAction();
    });
    btnClear.addEventListener('click', () => {
      input.value = '';
      detectFormat('');
      playClick(420);
    });
  }

  // ------------------------------------------------------------------------
  // 12. Command Palette (Ctrl+K), Shortcuts Modal & Legal Modal
  // ------------------------------------------------------------------------
  function initModalsAndPalette() {
    const cmdModal = document.getElementById('cmd-palette-modal');
    const cmdInput = document.getElementById('cmd-palette-input');
    const cmdList = document.getElementById('cmd-palette-list');
    const shortcutsModal = document.getElementById('shortcuts-modal');
    const legalModal = document.getElementById('legal-modal');
    let selectedIndex = 0;

    const COMMANDS = [
      ...WORKBENCHES.map((w, i) => ({
        title: w.title,
        cat: `Jump (${i + 1})`,
        icon: w.icon,
        run: () => switchWorkbench(w.id)
      })),
      {
        title: 'Load Sample JSON Payload',
        cat: 'Quick Action',
        icon: 'fa-solid fa-flask',
        run: () => { switchWorkbench('json-studio'); document.getElementById('btn-json-sample').click(); }
      },
      {
        title: 'Load Sample JWT Token',
        cat: 'Quick Action',
        icon: 'fa-solid fa-key',
        run: () => { switchWorkbench('jwt-debugger'); document.getElementById('btn-jwt-sample').click(); }
      },
      {
        title: 'Load Sample Diff Payloads',
        cat: 'Quick Action',
        icon: 'fa-solid fa-code-compare',
        run: () => { switchWorkbench('diff-checker'); document.getElementById('btn-diff-sample').click(); }
      },
      {
        title: 'Generate Batch UUIDs / ULIDs',
        cat: 'Quick Action',
        icon: 'fa-solid fa-bolt',
        run: () => { switchWorkbench('crypto-id-studio'); document.getElementById('btn-gen-ids').click(); }
      },
      {
        title: 'Toggle Paper Light / Studio Dark Theme',
        cat: 'Appearance',
        icon: 'fa-solid fa-circle-half-stroke',
        run: toggleTheme
      }
    ];

    function renderPalette() {
      const q = cmdInput.value.trim().toLowerCase();
      const filtered = COMMANDS.filter(c => c.title.toLowerCase().includes(q) || c.cat.toLowerCase().includes(q));
      if (selectedIndex >= filtered.length) selectedIndex = 0;

      cmdList.innerHTML = filtered.map((c, idx) => `
        <li class="cmd-item ${idx === selectedIndex ? 'selected' : ''}" data-cmd-idx="${idx}">
          <span class="cmd-item-title"><i class="${c.icon}"></i> ${escapeHtml(c.title)}</span>
          <span class="cmd-item-cat">${escapeHtml(c.cat)}</span>
        </li>
      `).join('');

      cmdList.querySelectorAll('.cmd-item').forEach(item => {
        item.addEventListener('click', () => {
          const cmd = filtered[Number(item.dataset.cmdIdx)];
          closeAllModals();
          if (cmd) cmd.run();
        });
      });

      return filtered;
    }

    function openCommandPalette() {
      closeAllModals();
      cmdModal.classList.add('open');
      cmdInput.value = '';
      selectedIndex = 0;
      renderPalette();
      setTimeout(() => cmdInput.focus(), 20);
      playClick(560);
    }

    cmdInput.addEventListener('input', () => {
      selectedIndex = 0;
      renderPalette();
    });

    cmdInput.addEventListener('keydown', (e) => {
      const q = cmdInput.value.trim().toLowerCase();
      const filtered = COMMANDS.filter(c => c.title.toLowerCase().includes(q) || c.cat.toLowerCase().includes(q));
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedIndex = filtered.length ? (selectedIndex + 1) % filtered.length : 0;
        renderPalette();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedIndex = filtered.length ? (selectedIndex - 1 + filtered.length) % filtered.length : 0;
        renderPalette();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const cmd = filtered[selectedIndex];
        closeAllModals();
        if (cmd) cmd.run();
      }
    });

    document.getElementById('btn-cmd-palette').addEventListener('click', openCommandPalette);
    document.getElementById('cmd-palette-close').addEventListener('click', closeAllModals);

    document.getElementById('btn-shortcuts').addEventListener('click', () => {
      closeAllModals();
      shortcutsModal.classList.add('open');
      playClick();
    });
    document.getElementById('shortcuts-modal-close').addEventListener('click', closeAllModals);

    // Legal Modal tabs
    const legalTabs = ['about', 'privacy', 'terms', 'contact'];
    function showLegalTab(tabName) {
      closeAllModals();
      legalTabs.forEach(t => {
        const btn = document.getElementById(`tab-${t}`);
        const content = document.getElementById(`content-${t}`);
        const active = t === tabName;
        if (btn) btn.classList.toggle('btn-accent', active);
        if (content) content.classList.toggle('active', active);
      });
      legalModal.classList.add('open');
    }

    legalTabs.forEach(t => {
      const btn = document.getElementById(`tab-${t}`);
      if (btn) btn.addEventListener('click', () => { showLegalTab(t); playClick(); });
    });

    document.querySelectorAll('.open-legal-modal').forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        showLegalTab(link.dataset.tab || 'about');
        playClick();
      });
    });

    document.getElementById('legal-modal-close').addEventListener('click', closeAllModals);

    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeAllModals();
      });
    });

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (cmdModal.classList.contains('open')) closeAllModals();
        else openCommandPalette();
        return;
      }

      if (e.key === 'Escape') {
        closeAllModals();
        return;
      }

      const diffPanel = document.getElementById('diff-checker');
      const isDiffActive = diffPanel && diffPanel.classList.contains('active');
      if (isDiffActive && typeof stepDiffHunkGlobal === 'function') {
        if ((e.altKey && e.key === 'ArrowDown') || (e.key === 'F7' && !e.shiftKey)) {
          e.preventDefault();
          stepDiffHunkGlobal(1);
          return;
        }
        if ((e.altKey && e.key === 'ArrowUp') || (e.key === 'F7' && e.shiftKey)) {
          e.preventDefault();
          stepDiffHunkGlobal(-1);
          return;
        }
      }

      if (isTypingInInput(e.target)) return;

      if (isDiffActive && typeof stepDiffHunkGlobal === 'function' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const lk = e.key.toLowerCase();
        if (lk === 'n' || lk === 'j') {
          e.preventDefault();
          stepDiffHunkGlobal(1);
          return;
        }
        if (lk === 'p' || lk === 'k') {
          e.preventDefault();
          stepDiffHunkGlobal(-1);
          return;
        }
      }

      if (e.key === '?') {
        e.preventDefault();
        closeAllModals();
        shortcutsModal.classList.add('open');
      } else if (e.key.toLowerCase() === 't') {
        toggleTheme();
      } else if (/^[1-8]$/.test(e.key)) {
        const wb = WORKBENCHES[Number(e.key) - 1];
        if (wb) switchWorkbench(wb.id);
      }
    });
  }

  // ------------------------------------------------------------------------
  // 13. Bootstrap on DOMContentLoaded
  // ------------------------------------------------------------------------
  document.addEventListener('DOMContentLoaded', () => {
    updateThemeIcon();
    updateSfxButton();

    document.getElementById('btn-theme-toggle').addEventListener('click', toggleTheme);
    document.getElementById('btn-sfx-toggle').addEventListener('click', () => {
      sfxEnabled = !sfxEnabled;
      try { localStorage.setItem('corelume-sfx', String(sfxEnabled)); } catch (e) {}
      updateSfxButton();
      if (sfxEnabled) {
        playClick(600);
        setTimeout(() => playClick(840), 55);
      }
      showToast(sfxEnabled ? 'Tactile SFX enabled' : 'Tactile SFX muted');
    });

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => switchWorkbench(btn.dataset.target));
    });

    initJsonStudio();
    initJwtDebugger();
    initRegexLab();
    initDiffChecker();
    initCronLab();
    initEpochConverter();
    initCodecStudio();
    initCryptoIdStudio();
    initSmartDetector();
    initModalsAndPalette();
  });
})();
