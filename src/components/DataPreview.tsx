import { useState, useMemo } from 'react';
import { Table, Info } from 'lucide-react';

interface DataPreviewProps {
  data: string;
  fileName: string;
}

export function DataPreview({ data, fileName }: DataPreviewProps) {
  const [showFull, setShowFull] = useState(false);

  const { headers, rows, totalRows, totalCols } = useMemo(() => {
    const lines = data.trim().split('\n');
    const headers = lines[0]?.split(',') || [];
    const rows = lines.slice(1).map(line => line.split(','));
    
    return {
      headers,
      rows,
      totalRows: rows.length,
      totalCols: headers.length,
    };
  }, [data]);

  const displayRows = showFull ? rows : rows.slice(0, 5);

  return (
    <div className="w-full max-w-4xl mx-auto mt-8">
      <div className="bg-white rounded-xl shadow-md border border-gray-100 overflow-hidden">
        <div className="bg-gray-50 px-6 py-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Table className="w-5 h-5 text-primary-600" />
              <h3 className="font-semibold text-gray-800">数据预览</h3>
              <span className="text-sm text-gray-500">({fileName})</span>
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1">
                <Info className="w-4 h-4" />
                {totalRows} 行, {totalCols} 列
              </span>
              {rows.length > 5 && (
                <button
                  onClick={() => setShowFull(!showFull)}
                  className="text-accent-600 hover:text-accent-700 font-medium transition-colors"
                >
                  {showFull ? '收起' : `查看全部 ${totalRows} 行`}
                </button>
              )}
            </div>
          </div>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-primary-50">
                <th className="px-4 py-3 text-left text-xs font-semibold text-primary-700 uppercase tracking-wider w-16">
                  #
                </th>
                {headers.map((header, index) => (
                  <th
                    key={index}
                    className="px-4 py-3 text-left text-xs font-semibold text-primary-700 uppercase tracking-wider"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {displayRows.map((row, rowIndex) => (
                <tr
                  key={rowIndex}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {showFull ? rowIndex + 1 : rowIndex + 1}
                  </td>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex} className="px-4 py-3 text-sm text-gray-700">
                      {cell || '-'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {!showFull && rows.length > 5 && (
          <div className="bg-gray-50 px-6 py-3 text-center text-sm text-gray-500">
            ... 还有 {rows.length - 5} 行数据未显示
          </div>
        )}
      </div>
    </div>
  );
}
