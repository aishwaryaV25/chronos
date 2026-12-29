'use client';
import { Page } from '@/site/Page';
export default function Failed({ reset }: { reset: () => void }) {
  return <Page title="Something broke" lead="This page had a problem. Your bots and links are safe."><button onClick={reset}>Try again</button></Page>;
}
