import React from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

/**
 * 📐 MATH TEXT & LATEX FORMULA RENDERER (KaTeX)
 * ============================================================================
 * Tự động nhận diện công thức LaTeX trong chuỗi văn bản:
 *   - Block formula: $$ ... $$ (hiển thị phân số/ma trận cỡ lớn giữa dòng)
 *   - Inline formula: $ ... $ (số mũ, chỉ số dưới, phân số gọn trong câu)
 */
export function MathFormula({ tex, displayMode = false, className = '' }) {
  const html = React.useMemo(() => {
    try {
      return katex.renderToString(tex, {
        displayMode,
        throwOnError: false,
        strict: false
      });
    } catch {
      return tex;
    }
  }, [tex, displayMode]);

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export default function MathText({ text, className = '' }) {
  if (!text || typeof text !== 'string') return null;

  // Split by $$...$$ first, then $...$
  const tokens = text.split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g);

  return (
    <span className={className}>
      {tokens.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith('$$') && part.endsWith('$$')) {
          const tex = part.slice(2, -2).trim();
          return (
            <span key={idx} className="block my-2 overflow-x-auto">
              <MathFormula tex={tex} displayMode={true} />
            </span>
          );
        }
        if (part.startsWith('$') && part.endsWith('$')) {
          const tex = part.slice(1, -1).trim();
          return <MathFormula key={idx} tex={tex} displayMode={false} />;
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}
