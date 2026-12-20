"use client";

import { marked } from "marked";
import DOMPurify from "dompurify";
import { useMemo } from "react";

marked.setOptions({ breaks: true, gfm: true });

interface Props {
  content: string;
}

/** Renders assistant markdown safely: marked → DOMPurify → dangerouslySetInnerHTML */
export function Markdown({ content }: Props) {
  const html = useMemo(() => {
    const raw = marked.parse(content, { async: false }) as string;
    return DOMPurify.sanitize(raw, {
      ALLOWED_TAGS: ["p", "br", "strong", "em", "code", "pre", "ul", "ol", "li", "a", "h1", "h2", "h3", "h4", "blockquote", "table", "thead", "tbody", "tr", "th", "td", "hr", "span"],
      ALLOWED_ATTR: ["href", "title", "class"],
    });
  }, [content]);

  return (
    <div
      className={`prose-sm max-w-none text-sm leading-relaxed [&_a]:text-accent [&_a]:underline [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-0.5 [&_h1]:text-lg [&_h1]:font-bold [&_h2]:text-base [&_h2]:font-semibold [&_h3]:font-semibold [&_blockquote]:border-l-2 [&_blockquote]:border-accent [&_blockquote]:pl-3 [&_blockquote]:italic [&_table]:w-full [&_table]:text-xs [&_th]:text-left [&_th]:font-semibold [&_td]:border-t [&_td]:border-border/60 [&_td]:py-1 [&_td]:pr-3`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
