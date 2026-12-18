// The colour tokens of whatever the theme playground shows: its tone, or your own colours.
import { useEffect, useState } from 'react';

type Token = [name: string, token: string, value: string];

export default function TokenList({ initial }: { initial: Token[] }) {
  const [tokens, setTokens] = useState<Token[]>(initial);
  useEffect(() => {
    const shown = (window as unknown as { __lgDocsTokens?: Token[] }).__lgDocsTokens;
    if (shown) setTokens(shown);
    const on = (e: Event): void => setTokens((e as CustomEvent<Token[]>).detail);
    window.addEventListener('lg-docs-tokens', on);
    return () => window.removeEventListener('lg-docs-tokens', on);
  }, []);
  return (
    <ul className="tokens">
      {tokens.map(([name, token, value]) => (
        <li key={token}>
          <span className="token-chip" style={{ background: value }} />
          <span className="token-text">
            <strong>{name}</strong>
            <code>{token}</code>
          </span>
          <span className="token-value">{value.toUpperCase()}</span>
        </li>
      ))}
    </ul>
  );
}
