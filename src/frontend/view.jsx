// The one view of a check, shared by the work item panel and the Confluence macro. No score, no verdict, no colour that reads as a warning.
import React from 'react';
import { Box, Heading, Inline, Link, Lozenge, Stack, Text } from '@forge/react';

const LOZENGE = {
  found: { text: 'Records found', appearance: 'inprogress' },
  none_under_name: { text: 'Nothing under this name', appearance: 'default' },
  not_checked: { text: 'Not checked', appearance: 'moved' },
};

const when = (iso) => String(iso || '').slice(0, 16).replace('T', ' ') + ' UTC';

export const CheckView = ({ check }) => (
  <Stack space="space.200">
    <Text>Records under "{check.asked}", checked {when(check.checkedAt)}.</Text>
    {check.findings.map((f) => (
      <Box key={f.source}>
        <Stack space="space.050">
          <Inline space="space.100" alignBlock="center">
            <Heading size="xsmall">{f.label}</Heading>
            <Lozenge appearance={(LOZENGE[f.status] || LOZENGE.not_checked).appearance}>{(LOZENGE[f.status] || LOZENGE.not_checked).text}</Lozenge>
          </Inline>
          <Text>{f.summary}</Text>
          {f.records.map((r, i) => (
            <Text key={`${f.source}-${i}`}>
              <Link href={r.link} openNewTab>{r.name}</Link>
              {r.cik ? ` · CIK ${r.cik}` : ''}{r.date ? ` · ${r.date}` : ''}{r.state ? ` · ${r.state}` : ''}
            </Text>
          ))}
          {f.similar.length ? <Text>Similar names, not counted: {f.similar.map((s) => s.name).join('; ')}</Text> : null}
        </Stack>
      </Box>
    ))}
    <Text>{check.note}</Text>
    <Text>{check.coverage}</Text>
  </Stack>
);
