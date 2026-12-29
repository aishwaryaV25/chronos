import type { Metadata } from 'next';
import { CrashDemo } from '@/site/CrashDemo';
import { Page } from '@/site/Page';
export const metadata: Metadata = { title: 'Crash the exchange' };
export default function Crash() {
  return (
    <Page title="Crash the exchange" lead="Confirmed orders must always survive a power cut. Unconfirmed ones may be lost. Try to break it.">
      <CrashDemo />
    </Page>
  );
}
