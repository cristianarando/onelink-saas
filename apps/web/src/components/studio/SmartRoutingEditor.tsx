"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, GitBranch, Lock, Play, Plus, Trash2 } from "lucide-react";
import {
  evaluateSmartRouting,
  type SmartRoutingDevice,
  type SmartRoutingOs,
  type SmartRoutingRule,
} from "@repo/shared";

export interface SmartRoutingEditorProps {
  rules: SmartRoutingRule[];
  onChangeRules: (next: SmartRoutingRule[]) => void;
  fallbackUrl: string;
  userPlanCode: string;
}

const DEVICES: SmartRoutingDevice[] = ["mobile", "desktop", "tablet"];
const OPERATING_SYSTEMS: SmartRoutingOs[] = [
  "iOS",
  "Android",
  "Windows",
  "macOS",
  "Linux",
];

function RuleRow({
  rule,
  index,
  totalRules,
  onChange,
  onMoveUp,
  onMoveDown,
  onRemove,
}: {
  rule: SmartRoutingRule;
  index: number;
  totalRules: number;
  onChange: (updated: SmartRoutingRule) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
}) {
  const [countriesDraft, setCountriesDraft] = useState(() =>
    (rule.countries || []).join(", ")
  );
  const [languagesDraft, setLanguagesDraft] = useState(() =>
    (rule.languages || []).join(", ")
  );

  const toggleDevice = (dev: SmartRoutingDevice) => {
    const current = rule.devices || [];
    const next = current.includes(dev)
      ? current.filter((d) => d !== dev)
      : [...current, dev];
    onChange({ ...rule, devices: next });
  };

  const toggleOs = (os: SmartRoutingOs) => {
    const current = rule.os || [];
    const next = current.includes(os)
      ? current.filter((o) => o !== os)
      : [...current, os];
    onChange({ ...rule, os: next });
  };

  const commitCountries = (raw: string) => {
    setCountriesDraft(raw);
    const parsed = raw
      .split(",")
      .map((item) => item.trim().toUpperCase())
      .filter((code) => /^[A-Z]{2}$/.test(code));
    onChange({ ...rule, countries: parsed });
  };

  const commitLanguages = (raw: string) => {
    setLanguagesDraft(raw);
    const parsed = raw
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter((code) => /^[a-z]{2,8}(-[a-z0-9]{2,8})?$/i.test(code));
    onChange({ ...rule, languages: parsed });
  };

  return (
    <div className="p-3 rounded-xl bg-zinc-900/90 border border-white/10 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono text-sky-300 font-semibold">
          Rule #{index + 1} (Evaluated in order)
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={index === 0}
            className="p-1 text-zinc-400 hover:text-white disabled:opacity-25 cursor-pointer"
            aria-label="Move rule higher priority"
            title="Move higher priority"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={index === totalRules - 1}
            className="p-1 text-zinc-400 hover:text-white disabled:opacity-25 cursor-pointer"
            aria-label="Move rule lower priority"
            title="Move lower priority"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="p-1 text-zinc-400 hover:text-rose-400 cursor-pointer"
            aria-label="Remove routing rule"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          type="text"
          value={rule.label || ""}
          onChange={(e) => onChange({ ...rule, label: e.target.value })}
          placeholder="Rule label (e.g. iOS App Store)"
          maxLength={80}
          className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/10 text-xs text-white placeholder-zinc-600 focus:outline-none"
        />
        <input
          type="url"
          value={rule.destinationUrl}
          onChange={(e) => onChange({ ...rule, destinationUrl: e.target.value })}
          placeholder="https://apps.apple.com/..."
          className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/10 text-xs font-mono text-white placeholder-zinc-600 focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div>
          <label className="block text-[10px] font-mono text-zinc-400 mb-1">
            Countries (ISO-2, e.g. US, ES, MX)
          </label>
          <input
            type="text"
            value={countriesDraft}
            onChange={(e) => commitCountries(e.target.value)}
            placeholder="Any country"
            className="w-full px-2.5 py-1 rounded-lg bg-zinc-950 border border-white/10 text-[11px] font-mono text-white placeholder-zinc-600 focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-[10px] font-mono text-zinc-400 mb-1">
            Languages (e.g. es, en, pt)
          </label>
          <input
            type="text"
            value={languagesDraft}
            onChange={(e) => commitLanguages(e.target.value)}
            placeholder="Any language"
            className="w-full px-2.5 py-1 rounded-lg bg-zinc-950 border border-white/10 text-[11px] font-mono text-white placeholder-zinc-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-mono text-zinc-500 mr-1">Devices:</span>
          {DEVICES.map((dev) => {
            const active = (rule.devices || []).includes(dev);
            return (
              <button
                key={dev}
                type="button"
                onClick={() => toggleDevice(dev)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono border cursor-pointer transition-colors ${
                  active
                    ? "bg-sky-500 text-zinc-950 border-sky-400 font-semibold"
                    : "bg-zinc-950 border-white/10 text-zinc-400 hover:text-white"
                }`}
              >
                {dev}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-mono text-zinc-500 mr-1">OS:</span>
          {OPERATING_SYSTEMS.map((os) => {
            const active = (rule.os || []).includes(os);
            return (
              <button
                key={os}
                type="button"
                onClick={() => toggleOs(os)}
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono border cursor-pointer transition-colors ${
                  active
                    ? "bg-emerald-500 text-zinc-950 border-emerald-400 font-semibold"
                    : "bg-zinc-950 border-white/10 text-zinc-400 hover:text-white"
                }`}
              >
                {os}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function SmartRoutingEditor({
  rules,
  onChangeRules,
  fallbackUrl,
  userPlanCode,
}: SmartRoutingEditorProps) {
  const maxRules =
    userPlanCode === "ENTERPRISE" ? 12 : userPlanCode === "PRO" ? 2 : 0;

  const [simCountry, setSimCountry] = useState("US");
  const [simLang, setSimLang] = useState("en");
  const [simDevice, setSimDevice] = useState<SmartRoutingDevice | "">("mobile");
  const [simOs, setSimOs] = useState<SmartRoutingOs | "">("iOS");

  const simulation = useMemo(() => {
    const safeFallback =
      fallbackUrl.trim() || "https://example.com/default-destination";
    return evaluateSmartRouting(rules, safeFallback, {
      country: simCountry.trim() ? simCountry.trim().toUpperCase() : undefined,
      language: simLang.trim() ? simLang.trim().toLowerCase() : undefined,
      device: simDevice || undefined,
      os: simOs || undefined,
    });
  }, [rules, fallbackUrl, simCountry, simLang, simDevice, simOs]);

  const handleAddRule = () => {
    if (rules.length >= maxRules) return;
    const nextRule: SmartRoutingRule = {
      id: `rule_${Date.now()}_${rules.length}`,
      label: `Rule ${rules.length + 1}`,
      destinationUrl: fallbackUrl.trim() || "https://",
      countries: [],
      languages: [],
      devices: [],
      os: [],
    };
    onChangeRules([...rules, nextRule]);
  };

  const handleMoveRule = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= rules.length) return;
    const next = [...rules];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    onChangeRules(next);
  };

  if (maxRules === 0) {
    return (
      <div className="p-3 rounded-xl bg-zinc-900/80 border border-white/10 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start gap-2 text-zinc-300">
          <Lock className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
          <span>
            Smart Conditional Routing (geo, device, OS &amp; language rules) requires{" "}
            <strong>Creator Pro ($2/mo)</strong> (2 rules) or{" "}
            <strong>Enterprise ($5/mo)</strong> (12 rules).
          </span>
        </div>
        <Link
          href="/studio/billing"
          className="px-3 py-1 rounded-full bg-sky-500 text-zinc-950 font-semibold text-[11px] hover:bg-sky-400 shrink-0 text-center"
        >
          Upgrade →
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-300">
          <GitBranch className="w-3.5 h-3.5" />
          <span>
            Conditional Rules ({rules.length}/{maxRules})
          </span>
        </span>
        <button
          type="button"
          onClick={handleAddRule}
          disabled={rules.length >= maxRules}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 text-[11px] font-medium text-sky-200 disabled:opacity-40 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          <span>Add Rule</span>
        </button>
      </div>

      {rules.length === 0 ? (
        <p className="text-[11px] text-zinc-400">
          Route visitors automatically based on country, browser language, mobile/desktop, or iOS/Android OS.
        </p>
      ) : (
        <div className="space-y-2.5">
          {rules.map((rule, idx) => (
            <RuleRow
              key={rule.id}
              rule={rule}
              index={idx}
              totalRules={rules.length}
              onChange={(updated) =>
                onChangeRules(rules.map((r) => (r.id === rule.id ? updated : r)))
              }
              onMoveUp={() => handleMoveRule(idx, idx - 1)}
              onMoveDown={() => handleMoveRule(idx, idx + 1)}
              onRemove={() =>
                onChangeRules(rules.filter((r) => r.id !== rule.id))
              }
            />
          ))}
        </div>
      )}

      {/* Live Routing Simulator */}
      <div className="p-3 rounded-xl bg-black/50 border border-sky-500/20 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase text-sky-300 font-semibold">
          <Play className="w-3 h-3" />
          <span>Live Simulator</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          <input
            type="text"
            value={simCountry}
            onChange={(e) => setSimCountry(e.target.value.toUpperCase())}
            placeholder="Country (US)"
            maxLength={2}
            className="px-2 py-1 rounded bg-zinc-900 border border-white/10 text-[11px] font-mono text-white"
          />
          <input
            type="text"
            value={simLang}
            onChange={(e) => setSimLang(e.target.value)}
            placeholder="Lang (es, en)"
            maxLength={10}
            className="px-2 py-1 rounded bg-zinc-900 border border-white/10 text-[11px] font-mono text-white"
          />
          <select
            value={simDevice}
            onChange={(e) => setSimDevice(e.target.value as SmartRoutingDevice | "")}
            className="px-2 py-1 rounded bg-zinc-900 border border-white/10 text-[11px] font-mono text-white"
          >
            <option value="">Any Device</option>
            {DEVICES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            value={simOs}
            onChange={(e) => setSimOs(e.target.value as SmartRoutingOs | "")}
            className="px-2 py-1 rounded bg-zinc-900 border border-white/10 text-[11px] font-mono text-white"
          >
            <option value="">Any OS</option>
            {OPERATING_SYSTEMS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>

        <div className="p-2 rounded-lg bg-zinc-950/90 border border-white/5 text-[11px] font-mono space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-zinc-400">Matched Rule:</span>
            <span
              className={
                simulation.matchedRule
                  ? "text-emerald-300 font-semibold"
                  : "text-zinc-400"
              }
            >
              {simulation.matchedRule
                ? simulation.matchedRule.label || simulation.matchedRule.id
                : "Default Fallback URL"}
            </span>
          </div>
          <div className="text-sky-300 truncate" title={simulation.destinationUrl}>
            → {simulation.destinationUrl}
          </div>
        </div>
      </div>
    </div>
  );
}
