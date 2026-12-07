import { isValidElement, type ReactNode } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link } from 'react-router-dom';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import rehypeSlug from 'rehype-slug';
import rehypeHighlight from 'rehype-highlight';
import { resolveMarkdownHref } from '../utils/links';
import { MermaidBlock } from './MermaidBlock';
import { CodeBlock } from './CodeBlock';

interface MarkdownViewerProps {
  content: string;
  currentFilePath: string;
  theme: 'light' | 'dark';
}

function extractText(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join('');
  }
  if (isValidElement(node) && node.props && typeof node.props === 'object') {
    return extractText((node.props as { children?: ReactNode }).children);
  }
  return '';
}

export function MarkdownViewer({
  content,
  currentFilePath,
  theme,
}: MarkdownViewerProps) {
  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSlug, rehypeHighlight]}
        components={{
          a({ href, children, ...props }) {
            const { isExternal, url } = resolveMarkdownHref(href, currentFilePath);
            if (isExternal) {
              return (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  {...props}
                >
                  {children}
                </a>
              );
            }
            if (url.startsWith('#')) {
              return (
                <a href={url} {...props}>
                  {children}
                </a>
              );
            }
            return (
              <Link to={url} {...props}>
                {children}
              </Link>
            );
          },
          pre({ children }) {
            const childArray = Array.isArray(children) ? children : [children];
            const firstChild = childArray[0];

            if (isValidElement(firstChild)) {
              const props = firstChild.props as {
                className?: string;
                children?: ReactNode;
              };
              const className = props.className || '';
              const match = className.match(/language-([\w-]+)/);
              const lang = match ? match[1] : undefined;
              const rawText = extractText(props.children);

              if (lang === 'mermaid') {
                return <MermaidBlock chart={rawText} theme={theme} />;
              }

              return (
                <CodeBlock language={lang} rawText={rawText}>
                  {children}
                </CodeBlock>
              );
            }

            return <pre>{children}</pre>;
          },
          table({ children, ...props }) {
            return (
              <div className="table-scroll">
                <table {...props}>{children}</table>
              </div>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
