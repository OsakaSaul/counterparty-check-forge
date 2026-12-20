// Jira / Jira Service Management work item panel: shows the last check made on this work item (by the Rovo agent or from here),
// and lets an agent run a new one by typing the business name.
import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Button, Inline, SectionMessage, Spinner, Stack, Text, Textfield } from '@forge/react';
import { invoke } from '@forge/bridge';
import { CheckView } from './view';

const App = () => {
  const [state, setState] = useState({ loading: true, check: null, message: '' });
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    invoke('getLastCheck').then((r) => {
      setState({ loading: false, check: (r && r.ok && r.check) || null, message: r && !r.ok ? r.message : '' });
      if (r && r.check) setName(r.check.asked);
    });
  }, []);

  const run = async () => {
    setBusy(true);
    const r = await invoke('runCheck', { company: name });
    setState({ loading: false, check: r && r.ok ? r.check : state.check, message: r && !r.ok ? r.message : '' });
    setBusy(false);
  };

  return (
    <Stack space="space.200">
      <Inline space="space.100" alignBlock="end">
        {/* Uncontrolled on purpose: a controlled UI Kit field round-trips every key through the bridge and drops typing. */}
        {state.loading ? null : <Textfield name="company" placeholder="Business name, as on the request" defaultValue={name} onChange={(e) => setName(e.target.value)} />}
        <Button appearance="primary" isDisabled={busy || name.trim().length < 2} onClick={run}>{busy ? 'Checking' : 'Check'}</Button>
      </Inline>
      {state.message ? <SectionMessage appearance="warning"><Text>{state.message}</Text></SectionMessage> : null}
      {state.loading || busy ? <Inline space="space.100" alignBlock="center"><Spinner size="small" /><Text>{busy ? 'Reading the public records' : 'Loading the last check'}</Text></Inline> : null}
      {!state.loading && !busy && state.check ? <CheckView check={state.check} /> : null}
      {!state.loading && !busy && !state.check ? <Text>No check on this work item yet. Type the business name and press Check, or ask the Counterparty Check agent in Rovo chat.</Text> : null}
    </Stack>
  );
};

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
