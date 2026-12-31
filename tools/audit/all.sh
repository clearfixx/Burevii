#!/bin/sh
# CORE-08. Every measurement anew, about two hours on two cores. Results go to docs/data, tables to docs.
cd "$(dirname "$0")/../.." || exit 1
T=$(mktemp -d)
# AUDIT_DIR=docs/data/core09 AUDIT_BASE=name sh tools/audit/all.sh   keeps an earlier set of results beside the new one
[ -n "$AUDIT_DIR" ] && mkdir -p "$AUDIT_DIR"
node tools/audit/density.cjs >/dev/null
node tools/audit/migration.cjs >/dev/null
for t in combat expeditions; do
 node tools/audit/$t.cjs --part 0/2 --out "$T/$t-0.json" & node tools/audit/$t.cjs --part 1/2 --out "$T/$t-1.json" & wait
done
node tools/audit/today.cjs &
node tools/audit/progression.cjs --what grow --profile development --out "$T/p-0.json" & wait
node tools/audit/progression.cjs --what grow --profile proposal --out "$T/p-1.json" &
{ node tools/audit/progression.cjs --what afk --out "$T/p-2.json"; node tools/audit/progression.cjs --what night --out "$T/p-3.json"; node tools/audit/progression.cjs --what curve --out "$T/p-4.json"; } & wait
node tools/audit/join.cjs combat-balance.json "$T"/combat-*.json
node tools/audit/join.cjs expedition-economy.json "$T"/expeditions-*.json
node tools/audit/join.cjs progression.json "$T"/p-*.json
[ -z "$AUDIT_DIR" ] && node tools/audit/report.cjs
echo готово
