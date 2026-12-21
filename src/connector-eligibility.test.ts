import { readFileSync } from 'node:fs';
import { it, expect } from 'vitest';
const candidates = [
  ['hamilton-county-auditor', 'auditor_lookup_parcel_facts'],
  ['cagis', 'cagis_lookup_property_activity'],
  ['brave-search', 'brave_web_search'],
  ['google-workspace', 'calendar_list'],
  ['swe-engineering', 'swe_manual_list'],
];
it.each(candidates)('publishes only reviewed tools for %s', (stack, tool) => {
  const manifest = JSON.parse(readFileSync('catalog/stacks/' + stack + '/manifest.json', 'utf8'));
  expect(manifest.surface).toBe('both');
  expect(manifest.provides.tools).toContain(tool);
  expect(manifest.toolSurfaces[tool]).toBe('cloud-hosted');
  if (stack !== 'swe-engineering') expect(Object.keys(manifest.toolSurfaces)).toEqual([tool]);
});
