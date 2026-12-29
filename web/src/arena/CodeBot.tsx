import { javascript } from '@codemirror/lang-javascript';
import CodeMirror from '@uiw/react-codemirror';

const extensions = [javascript()];
export default function CodeBot({ source, onChange }: { source: string; onChange: (s: string) => void }) {
  return (
    <div className="code">
      <CodeMirror value={source} height="330px" theme="light" extensions={extensions} onChange={onChange}
        aria-label="Your bot's code" basicSetup={{ foldGutter: false }} />
      <p>Read <code>m.fair</code>, <code>position</code>, <code>flow</code>, <code>bestBid</code>, <code>bestAsk</code> and <code>step</code>.
        Add <code>keep: 1</code> to your answer to hold your place in the queue.
        Your code runs in a sealed sandbox.</p>
    </div>
  );
}
