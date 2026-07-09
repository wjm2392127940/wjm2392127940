import { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import { Download, Copy, Check } from 'lucide-react';

interface ReportViewerProps {
  report: string;
  fileName: string;
}

export function ReportViewer({ report, fileName }: ReportViewerProps) {
  const [copied, setCopied] = useState(false);

  const handleDownload = () => {
    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}_report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(report);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const tableOfContents = useMemo(() => {
    const headings = report.match(/^#{2,3}\s+.+/gm) || [];
    return headings.map((heading, index) => {
      const match = heading.match(/^#+/);
      const level = match ? match[0].length : 2;
      const text = heading.replace(/^#+\s+/, '');
      const id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      return { level, text, id, index };
    });
  }, [report]);

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      <aside className="lg:w-64 flex-shrink-0">
        <div className="bg-white rounded-xl shadow-md border border-gray-100 p-4 sticky top-4">
          <h3 className="font-semibold text-gray-800 mb-4">目录</h3>
          <nav className="space-y-1">
            {tableOfContents.map((item) => (
              <a
                key={item.index}
                href={`#${item.id}`}
                className={`
                  block px-3 py-2 rounded-lg text-sm transition-colors
                  ${item.level === 2 
                    ? 'text-gray-700 hover:bg-primary-50 hover:text-primary-600' 
                    : 'text-gray-500 hover:bg-gray-50 ml-4'
                  }
                `}
              >
                {item.text}
              </a>
            ))}
          </nav>
        </div>
      </aside>
      
      <main className="flex-1">
        <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
          <div className="bg-gradient-to-r from-primary-50 to-accent-50 px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-gray-800">分析报告</h2>
              <p className="text-sm text-gray-500">{fileName}</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={handleCopy}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-green-500" />
                    <span className="text-sm">已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span className="text-sm">复制内容</span>
                  </>
                )}
              </button>
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg transition-colors"
              >
                <Download className="w-4 h-4" />
                <span className="text-sm">下载报告</span>
              </button>
            </div>
          </div>
          
          <div className="prose prose-lg p-8 max-w-none">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeHighlight]}
              components={{
                h2: ({ children, ...props }) => (
                  <h2 
                    id={typeof children === 'string' ? children.toLowerCase().replace(/[^a-z0-9]+/g, '-') : ''}
                    className="text-2xl font-bold text-primary-700 mt-8 mb-4 pb-2 border-b-2 border-primary-100"
                    {...props}
                  >
                    {children}
                  </h2>
                ),
                h3: ({ children, ...props }) => (
                  <h3 
                    id={typeof children === 'string' ? children.toLowerCase().replace(/[^a-z0-9]+/g, '-') : ''}
                    className="text-xl font-semibold text-primary-600 mt-6 mb-3"
                    {...props}
                  >
                    {children}
                  </h3>
                ),
                p: ({ children, ...props }) => (
                  <p className="text-gray-700 leading-relaxed mb-4" {...props}>
                    {children}
                  </p>
                ),
                ul: ({ children, ...props }) => (
                  <ul className="list-disc list-inside mb-4 space-y-2 text-gray-700" {...props}>
                    {children}
                  </ul>
                ),
                ol: ({ children, ...props }) => (
                  <ol className="list-decimal list-inside mb-4 space-y-2 text-gray-700" {...props}>
                    {children}
                  </ol>
                ),
                li: ({ children, ...props }) => (
                  <li className="ml-2" {...props}>
                    {children}
                  </li>
                ),
                table: ({ children, ...props }) => (
                  <div className="overflow-x-auto my-4" {...props}>
                    <table className="w-full border-collapse">
                      {children}
                    </table>
                  </div>
                ),
                th: ({ children, ...props }) => (
                  <th className="bg-primary-50 px-4 py-3 text-left text-sm font-semibold text-primary-700 border border-primary-100" {...props}>
                    {children}
                  </th>
                ),
                td: ({ children, ...props }) => (
                  <td className="px-4 py-3 text-sm text-gray-700 border border-gray-100" {...props}>
                    {children}
                  </td>
                ),
                code: ({ className, children }) => {
                  const isBlock = className?.includes('language-');
                  if (isBlock) {
                    return (
                      <pre className="bg-gray-900 text-white p-4 rounded-lg overflow-x-auto my-4">
                        <code className={className}>{children}</code>
                      </pre>
                    );
                  }
                  return (
                    <code className="bg-gray-100 text-primary-600 px-2 py-1 rounded text-sm font-mono">
                      {children}
                    </code>
                  );
                },
                blockquote: ({ children, ...props }) => (
                  <blockquote className="border-l-4 border-accent-500 pl-4 py-2 my-4 italic text-gray-600 bg-accent-50 rounded-r-lg" {...props}>
                    {children}
                  </blockquote>
                ),
              }}
            >
              {report}
            </ReactMarkdown>
          </div>
        </div>
      </main>
    </div>
  );
}
