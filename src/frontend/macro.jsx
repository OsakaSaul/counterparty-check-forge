// Confluence macro: embeds a check of one business on a page (for a vendor onboarding page, a supplier list, a due-diligence note).
// Answers are cached for 12 hours, so viewing the page again does not use the shared free searches.
import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Inline, Label, SectionMessage, Spinner, Text, Textfield, useConfig } from '@forge/react';
import { invoke } from '@forge/bridge';
import { CheckView } from './view';

const App = () => {
  const config = useConfig();
  const company = String((config && config.company) || '').trim();
  const [r, setR] = useState(null);
  useEffect(() => { if (company.length >= 2) invoke('runCheck', { company }).then(setR); }, [company]);
  if (company.length < 2) return <Text>Edit this macro and type the business name to check.</Text>;
  if (!r) return <Inline space="space.100" alignBlock="center"><Spinner size="small" /><Text>Reading the public records for {company}</Text></Inline>;
  if (!r.ok) return <SectionMessage appearance="warning"><Text>{r.message}</Text></SectionMessage>;
  return <CheckView check={r.check} />;
};

const Config = () => (
  <>
    <Label labelFor="company">Business name</Label>
    <Textfield id="company" name="company" placeholder="As the business writes it, e.g. Acme Supplies LLC" />
  </>
);

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
ForgeReconciler.addConfig(<Config />);
