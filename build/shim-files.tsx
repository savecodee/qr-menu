/* Local stand-in for the private @instinct/files kit: same two exports the
   demos use, with no page chrome of their own. */
import React from 'react';

export function FileRouter({ children }: { children?: React.ReactNode }) {
    return <>{children}</>;
}

export function FileCard({ children, lang, dir }: { children?: React.ReactNode; lang?: string; dir?: string }) {
    return <div className="file-card" lang={lang} dir={dir}>{children}</div>;
}
