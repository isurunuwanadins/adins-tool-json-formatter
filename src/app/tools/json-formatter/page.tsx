'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Braces,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sun,
  Moon,
  Copy,
  Download,
  Trash2,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Minimize2,
  FileCode2,
  FolderTree,
  SlidersHorizontal,
} from 'lucide-react';

type IndentMode = '2' | '4' | 'tab' | 'minify';
type OutputTab = 'code' | 'tree' | 'ts';

const SAMPLES: Record<string, string> = {
  'API Response': JSON.stringify(
    {
      status: 'success',
      code: 200,
      timestamp: '2026-12-06T04:15:00Z',
      data: {
        user: { id: 1042, name: 'Isuru Sameera', role: 'Architect', country: 'LK' },
        projects: ['Lotus Tower POS', 'Vevra Cloud', 'Adins Tools'],
        metrics: { uptime: 99.98, latencyMs: 11.4, active: true },
      },
    },
    null,
    2
  ),
  'E-Commerce Order': JSON.stringify(
    {
      orderId: 'ORD-98241',
      currency: 'LKR',
      paid: true,
      items: [
        { sku: 'POS-PRN-01', name: 'Thermal Receipt Printer', qty: 2, price: 42500 },
        { sku: 'NFC-WRB-50', name: 'RFID Wristband Pack', qty: 5, price: 8900 },
      ],
      total: 129500,
    },
    null,
    2
  ),
  'Config JSON': JSON.stringify(
    {
      app: 'adins-studio',
      offline: true,
      features: { treeView: true, tsGen: true, keySort: false },
      limits: { maxUploadMb: 25, timeoutMs: 5000 },
    },
    null,
    2
  ),
};

function sortObjectKeys(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortObjectKeys);
  if (val !== null && typeof val === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const k of Object.keys(val as Record<string, unknown>).sort((a, b) => a.localeCompare(b))) {
      sorted[k] = sortObjectKeys((val as Record<string, unknown>)[k]);
    }
    return sorted;
  }
  return val;
}

function jsonToTs(data: unknown, rootName = 'Root'): string {
  const interfaces: string[] = [];
  const seen = new Set<string>();

  const toPascal = (s: string) =>
    s
      .replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase())
      .replace(/^[a-z]/, (c) => c.toUpperCase()) || 'Item';

  const inferType = (val: unknown, nameHint: string): string => {
    if (val === null) return 'null';
    if (Array.isArray(val)) {
      if (val.length === 0) return 'unknown[]';
      const elemTypes = Array.from(new Set(val.map((v) => inferType(v, `${nameHint}Item`))));
      return elemTypes.length === 1 ? `${elemTypes[0]}[]` : `(${elemTypes.join(' | ')})[]`;
    }
    if (typeof val === 'object') {
      const ifaceName = toPascal(nameHint);
      if (!seen.has(ifaceName)) {
        seen.add(ifaceName);
        const entries = Object.entries(val as Record<string, unknown>);
        const lines = entries.map(([k, v]) => {
          const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k);
          return `  ${safeKey}: ${inferType(v, k)};`;
        });
        interfaces.push(`export interface ${ifaceName} {\n${lines.join('\n')}\n}`);
      }
      return ifaceName;
    }
    return typeof val;
  };

  const rootType = inferType(data, rootName);
  if (interfaces.length === 0) return `export type ${rootName} = ${rootType};`;
  return interfaces.reverse().join('\n\n');
}

function countStats(val: unknown, depth = 0): { keys: number; maxDepth: number } {
  if (Array.isArray(val)) {
    let keys = 0;
    let maxDepth = depth;
    for (const item of val) {
      const sub = countStats(item, depth + 1);
      keys += sub.keys;
      if (sub.maxDepth > maxDepth) maxDepth = sub.maxDepth;
    }
    return { keys, maxDepth };
  }
  if (val !== null && typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>);
    let keys = entries.length;
    let maxDepth = depth + 1;
    for (const [, v] of entries) {
      const sub = countStats(v, depth + 1);
      keys += sub.keys;
      if (sub.maxDepth > maxDepth) maxDepth = sub.maxDepth;
    }
    return { keys, maxDepth };
  }
  return { keys: 0, maxDepth: depth };
}

function JsonTreeNode({ name, value, depth = 0 }: { name?: string; value: unknown; depth?: number }) {
  const [open, setOpen] = useState(depth < 2);
  const isArr = Array.isArray(value);
  const isObj = value !== null && typeof value === 'object';

  if (!isObj) {
    const color =
      typeof value === 'string'
        ? 'text-emerald-600 dark:text-emerald-400'
        : typeof value === 'number'
          ? 'text-blue-600 dark:text-blue-400'
          : typeof value === 'boolean'
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-rose-500';
    return (
      <div className="font-mono text-xs py-0.5 pl-4 flex items-start gap-1.5">
        {name !== undefined && <span className="text-slate-600 dark:text-slate-300 font-semibold">{name}:</span>}
        <span className={`${color} break-all`}>{JSON.stringify(value)}</span>
      </div>
    );
  }

  const entries = isArr
    ? (value as unknown[]).map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>);

  return (
    <div className="font-mono text-xs">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 py-0.5 px-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer text-left"
      >
        {open ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
        {name !== undefined && <span className="text-slate-700 dark:text-slate-200 font-semibold">{name}:</span>}
        <span className="text-slate-400">
          {isArr ? `Array(${entries.length})` : `Object{${entries.length}}`}
        </span>
      </button>
      {open && (
        <div className="pl-4 border-l border-slate-200 dark:border-slate-800 ml-2">
          {entries.map(([k, v]) => (
            <JsonTreeNode key={k} name={k} value={v} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function JsonFormatterPage() {
  const [input, setInput] = useState<string>('');
  const [indentMode, setIndentMode] = useState<IndentMode>('2');
  const [sortKeys, setSortKeys] = useState<boolean>(false);
  const [autoFormat, setAutoFormat] = useState<boolean>(true);
  const [outputTab, setOutputTab] = useState<OutputTab>('code');
  const [manualOutput, setManualOutput] = useState<string>('');
  const [manualError, setManualError] = useState<string | null>(null);

  const [railCollapsed, setRailCollapsed] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {}
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2000);
  };

  const parsedResult = useMemo(() => {
    if (!input.trim()) {
      return { valid: true, empty: true, parsed: null as unknown, formatted: '', tsCode: '', error: null as string | null, stats: { keys: 0, maxDepth: 0 } };
    }
    try {
      const raw = JSON.parse(input);
      const data = sortKeys ? sortObjectKeys(raw) : raw;
      const space = indentMode === 'minify' ? undefined : indentMode === 'tab' ? '\t' : Number(indentMode);
      const formatted = JSON.stringify(data, null, space);
      const tsCode = jsonToTs(data);
      const stats = countStats(data);
      return { valid: true, empty: false, parsed: data, formatted, tsCode, error: null, stats };
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Invalid JSON';
      return { valid: false, empty: false, parsed: null, formatted: '', tsCode: '', error: msg, stats: { keys: 0, maxDepth: 0 } };
    }
  }, [input, indentMode, sortKeys]);

  const activeOutput = autoFormat
    ? outputTab === 'ts'
      ? parsedResult.tsCode
      : parsedResult.formatted
    : manualOutput;
  const activeError = autoFormat ? parsedResult.error : manualError;

  const runAction = (mode: IndentMode) => {
    setIndentMode(mode);
    if (!input.trim()) return;
    try {
      const raw = JSON.parse(input);
      const data = sortKeys ? sortObjectKeys(raw) : raw;
      const space = mode === 'minify' ? undefined : mode === 'tab' ? '\t' : Number(mode);
      const out = JSON.stringify(data, null, space);
      setManualOutput(out);
      setManualError(null);
      setOutputTab('code');
      showToast(mode === 'minify' ? 'Minified JSON' : 'Formatted JSON');
    } catch (e: unknown) {
      setManualError(e instanceof Error ? e.message : 'Invalid JSON');
    }
  };

  const handleEscape = () => {
    if (!input.trim()) return;
    const escaped = JSON.stringify(input);
    if (autoFormat) {
      setInput(escaped);
    } else {
      setManualOutput(escaped);
      setManualError(null);
    }
    showToast('Escaped to JSON string');
  };

  const handleUnescape = () => {
    if (!input.trim()) return;
    try {
      const unescaped = JSON.parse(input);
      if (typeof unescaped === 'string') {
        setInput(unescaped);
        showToast('Unescaped JSON string');
      } else {
        showToast('Input is not a JSON-escaped string');
      }
    } catch {
      showToast('Invalid escaped string');
    }
  };

  const handleCopy = async () => {
    const textToCopy = outputTab === 'ts' ? parsedResult.tsCode : activeOutput;
    if (!textToCopy) return;
    await navigator.clipboard.writeText(textToCopy);
    showToast('Copied output to clipboard');
  };

  const handleDownload = () => {
    const text = outputTab === 'ts' ? parsedResult.tsCode : activeOutput;
    if (!text) return;
    const ext = outputTab === 'ts' ? 'ts' : 'json';
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `formatted.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded formatted.${ext}`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setInput(reader.result);
        showToast(`Loaded ${file.name}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const inputBytes = new Blob([input]).size;
  const outputBytes = new Blob([activeOutput]).size;

  return (
    <div className="fixed inset-0 z-[90] w-full h-[100dvh] overflow-hidden flex flex-col bg-[#F3F5F8] dark:bg-[#0B0F17] text-[#0F172A] dark:text-slate-100 transition-colors">
      {/* TOP BAR */}
      <header className="h-[52px] shrink-0 bg-white dark:bg-[#111827] border-b border-[#E5E7EB] dark:border-slate-800 px-3 sm:px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href="/tools"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 hover:bg-[#EFF6FF] dark:hover:bg-slate-700 text-[12px] font-semibold shrink-0"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back to Tools</span>
            <span className="sm:hidden">Tools</span>
          </Link>
          <div className="min-w-0">
            <div className="text-[14px] font-bold truncate flex items-center gap-1.5">
              <Braces className="w-4 h-4 text-[#2563EB] shrink-0" />
              JSON Formatter &amp; Validator Studio
            </div>
            <div className="text-[11px] text-[#94A3B8] truncate">
              Prettify • Minify • Interactive Tree • TypeScript Generator • 100% Offline
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!parsedResult.empty && (
            <span
              className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                parsedResult.valid
                  ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400'
              }`}
            >
              {parsedResult.valid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
              {parsedResult.valid ? 'Valid JSON' : 'Syntax Error'}
            </span>
          )}

          <button
            type="button"
            onClick={handleCopy}
            disabled={!activeOutput}
            className="px-2.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Copy</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={!activeOutput}
            className="px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 disabled:opacity-40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#2563EB]" />
            <span className="hidden sm:inline">Export</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setInput('');
              setManualOutput('');
              setManualError(null);
            }}
            className="p-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 text-rose-500 cursor-pointer"
            title="Clear input"
          >
            <Trash2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
          </button>
        </div>
      </header>

      {/* BODY */}
      <div className="flex-1 flex overflow-hidden">
        {/* LEFT RAIL */}
        <aside
          className={`hidden md:flex flex-col shrink-0 bg-white dark:bg-[#111827] border-r border-[#E5E7EB] dark:border-slate-800 transition-all duration-200 ${
            railCollapsed ? 'w-[52px]' : 'w-[252px]'
          }`}
        >
          <div className="p-2.5 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between">
            {!railCollapsed && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1.5 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#2563EB]" /> Options &amp; Tools
              </span>
            )}
            <button
              type="button"
              onClick={() => setRailCollapsed((v) => !v)}
              className="p-1.5 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 text-slate-500 ml-auto cursor-pointer"
              title={railCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {railCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          {!railCollapsed && (
            <div className="flex-1 overflow-y-auto p-3 space-y-4 text-xs">
              {/* Indentation */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Indentation</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { id: '2' as IndentMode, label: '2 Spaces' },
                    { id: '4' as IndentMode, label: '4 Spaces' },
                    { id: 'tab' as IndentMode, label: 'Tab (\\t)' },
                    { id: 'minify' as IndentMode, label: 'Minify' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => runAction(opt.id)}
                      className={`px-2.5 py-1.5 rounded-lg font-semibold border cursor-pointer transition-all ${
                        indentMode === opt.id
                          ? 'bg-[#EFF6FF] dark:bg-blue-600/20 border-[#2563EB]/40 text-[#2563EB] dark:text-blue-400'
                          : 'bg-[#F8FAFC] dark:bg-slate-800/60 border-[#E5E7EB] dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Behavior</div>
                <label className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between cursor-pointer font-semibold">
                  <span>Auto-Format Live</span>
                  <input type="checkbox" checked={autoFormat} onChange={(e) => setAutoFormat(e.target.checked)} className="accent-[#2563EB]" />
                </label>
                <label className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 border border-[#E5E7EB] dark:border-slate-700 flex items-center justify-between cursor-pointer font-semibold">
                  <span>Sort Keys (A → Z)</span>
                  <input type="checkbox" checked={sortKeys} onChange={(e) => setSortKeys(e.target.checked)} className="accent-[#2563EB]" />
                </label>
              </div>

              {/* Quick Actions */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Transform</div>
                <button
                  type="button"
                  onClick={() => runAction('2')}
                  className="w-full px-3 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Format JSON
                </button>
                <button
                  type="button"
                  onClick={() => runAction('minify')}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#CBD5E1] dark:border-slate-700 font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" /> Minify JSON
                </button>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={handleEscape}
                    className="px-2 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 font-semibold cursor-pointer"
                  >
                    Escape
                  </button>
                  <button
                    type="button"
                    onClick={handleUnescape}
                    className="px-2 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 font-semibold cursor-pointer"
                  >
                    Unescape
                  </button>
                </div>
              </div>

              {/* Samples & Upload */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Load Sample / File</div>
                <input ref={fileInputRef} type="file" accept=".json,.txt" onChange={handleFileUpload} className="hidden" />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full px-3 py-2 rounded-lg bg-[#EFF6FF] dark:bg-blue-600/15 border border-[#2563EB]/30 text-[#2563EB] dark:text-blue-400 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> Upload .JSON File
                </button>
                {Object.entries(SAMPLES).map(([name, json]) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      setInput(json);
                      showToast(`Loaded ${name} sample`);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/60 hover:border-[#2563EB]/40 border border-transparent font-semibold cursor-pointer"
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* SPLIT WORKSPACE */}
        <main className="flex-1 flex flex-col overflow-hidden p-3 sm:p-4 gap-3 min-w-0">
          {toastMsg && (
            <div className="fixed top-20 right-6 z-50 px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-semibold shadow-xl flex items-center gap-2 border border-slate-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              {toastMsg}
            </div>
          )}

          {/* Mobile Quick Controls */}
          <div className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-1 shrink-0">
            <button type="button" onClick={() => runAction('2')} className="shrink-0 px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-bold">
              Format
            </button>
            <button type="button" onClick={() => runAction('minify')} className="shrink-0 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 text-xs font-semibold">
              Minify
            </button>
            <button type="button" onClick={() => setSortKeys((v) => !v)} className={`shrink-0 px-3 py-1.5 rounded-lg border text-xs font-semibold ${sortKeys ? 'bg-[#EFF6FF] border-[#2563EB] text-[#2563EB]' : 'bg-white dark:bg-slate-800 border-[#E5E7EB] dark:border-slate-700'}`}>
              Sort Keys
            </button>
            <button type="button" onClick={() => fileInputRef.current?.click()} className="shrink-0 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-[#E5E7EB] dark:border-slate-700 text-xs font-semibold">
              Upload
            </button>
          </div>

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 min-h-0">
            {/* LEFT PANE: INPUT */}
            <section className="rounded-2xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 shadow-sm flex flex-col overflow-hidden min-h-0">
              <div className="px-4 py-2.5 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Raw JSON Input</span>
                <span className="text-[11px] font-mono text-slate-400">
                  {input.split('\n').length} lines • {inputBytes.toLocaleString()} B
                </span>
              </div>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                spellCheck={false}
                placeholder="Paste or drop your JSON here..."
                className="flex-1 w-full p-4 bg-transparent font-mono text-[13px] leading-relaxed outline-none resize-none"
              />
            </section>

            {/* RIGHT PANE: OUTPUT / TREE / TS */}
            <section className="rounded-2xl bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-slate-800 shadow-sm flex flex-col overflow-hidden min-h-0">
              <div className="px-3 py-2 border-b border-[#E5E7EB] dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setOutputTab('code')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      outputTab === 'code' ? 'bg-[#EFF6FF] dark:bg-blue-600/20 text-[#2563EB] dark:text-blue-400' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Braces className="w-3.5 h-3.5" /> Output
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutputTab('tree')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      outputTab === 'tree' ? 'bg-[#EFF6FF] dark:bg-blue-600/20 text-[#2563EB] dark:text-blue-400' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <FolderTree className="w-3.5 h-3.5" /> Tree View
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutputTab('ts')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                      outputTab === 'ts' ? 'bg-[#EFF6FF] dark:bg-blue-600/20 text-[#2563EB] dark:text-blue-400' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <FileCode2 className="w-3.5 h-3.5" /> TypeScript
                  </button>
                </div>
                <span className="text-[11px] font-mono text-slate-400 hidden sm:inline">
                  {parsedResult.valid && !parsedResult.empty
                    ? `${parsedResult.stats.keys} keys • depth ${parsedResult.stats.maxDepth} • ${outputBytes.toLocaleString()} B`
                    : `${outputBytes.toLocaleString()} B`}
                </span>
              </div>

              {activeError ? (
                <div className="flex-1 p-5 bg-rose-50/60 dark:bg-rose-950/20 text-rose-700 dark:text-rose-300 font-mono text-xs space-y-2 overflow-auto">
                  <div className="font-bold text-sm flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    Invalid JSON Syntax
                  </div>
                  <p className="p-3 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-rose-200 dark:border-rose-900/50">
                    {activeError}
                  </p>
                </div>
              ) : outputTab === 'tree' ? (
                <div className="flex-1 overflow-auto p-4">
                  {parsedResult.empty ? (
                    <p className="text-xs text-slate-400 font-mono">Paste valid JSON on the left to inspect its interactive tree.</p>
                  ) : (
                    <JsonTreeNode value={parsedResult.parsed} />
                  )}
                </div>
              ) : (
                <textarea
                  value={activeOutput}
                  readOnly
                  spellCheck={false}
                  placeholder="Formatted result will appear here..."
                  className="flex-1 w-full p-4 bg-transparent font-mono text-[13px] leading-relaxed text-emerald-700 dark:text-emerald-300 outline-none resize-none"
                />
              )}
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}

// Copyright (c) 2026 Isuru Sameera (https://adins.lk)
