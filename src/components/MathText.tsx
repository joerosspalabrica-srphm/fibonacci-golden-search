import katex from 'katex';
import { useMemo } from 'react';

export function MathText({ tex, display = false }: { tex: string; display?: boolean }) {
  const html = useMemo(() => katex.renderToString(tex, {
    displayMode: display, throwOnError: false, trust: false, output: 'htmlAndMathml',
  }), [tex, display]);
  return <span className={display ? 'math-display' : 'math'} dangerouslySetInnerHTML={{ __html: html }} />;
}
