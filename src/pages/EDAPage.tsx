import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileSpreadsheet, Bot, Send, Sparkles, Download, Home, FileText } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useReportStore, ChatMessage } from '../store/reportStore';
import { generateReport, edaChat } from '../utils/api';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';

export function EDAPage() {
  const navigate = useNavigate();
  
  const uploadedData = useReportStore((state) => state.uploadedData);
  const uploadedFileName = useReportStore((state) => state.uploadedFileName);
  const setUploadedData = useReportStore((state) => state.setUploadedData);
  
  const chatMessages = useReportStore((state) => state.chatMessages);
  const addChatMessage = useReportStore((state) => state.addChatMessage);
  
  const [data, setData] = useState<string>(uploadedData);
  const [fileName, setFileName] = useState<string>(uploadedFileName);
  const [report, setReport] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string>('');

  const parseCSVData = useCallback((csv: string) => {
    const lines = csv.trim().split('\n');
    const headers = lines[0].split(',');
    const rows = lines.slice(1).map((line) => line.split(','));
    return { headers, rows };
  }, []);

  const handleFileSelect = async (selectedFile: File) => {
    try {
      const isExcel = selectedFile.name.match(/\.(xlsx|xls)$/i);
      
      if (isExcel) {
        const arrayBuffer = await selectedFile.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const csvContent = XLSX.utils.sheet_to_csv(worksheet, {
          FS: ',',
          blankrows: false,
        });
        setData(csvContent);
        setFileName(selectedFile.name);
        setUploadedData(csvContent, selectedFile.name);
        setError('');
      } else {
        const content = await selectedFile.text();
        setData(content);
        setFileName(selectedFile.name);
        setUploadedData(content, selectedFile.name);
        setError('');
      }
    } catch (err) {
      console.error('Failed to read file:', err);
      setError('文件读取失败，请重试');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFileSelect(files[0]);
    }
  };

  const handleGenerateReport = async () => {
    if (!data) return;
    
    setIsGenerating(true);
    setError('');
    
    try {
      const response = await generateReport(data, fileName);
      
      if (response.success && response.report) {
        setReport(response.report);
      } else {
        setError(response.error || '生成报告失败，请重试');
      }
    } catch {
      setError('网络错误，请检查连接后重试');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isSending) return;
    
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: inputMessage.trim(),
      timestamp: new Date(),
    };
    addChatMessage(userMessage);
    setInputMessage('');
    setIsSending(true);
    
    try {
      const history = chatMessages.map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));
      
      const response = await edaChat(inputMessage.trim(), history, data, report);
      
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response.response || '抱歉，我无法回答这个问题',
        timestamp: new Date(),
      };
      addChatMessage(assistantMessage);
    } catch {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '网络错误，请检查连接后重试',
        timestamp: new Date(),
      };
      addChatMessage(errorMessage);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleDownloadReport = () => {
    const blob = new Blob([report], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}_EDA_report.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const csvData = data ? parseCSVData(data) : null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      <div className="border-b border-slate-700 bg-slate-800/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/')}
                className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors"
              >
                <Home className="w-5 h-5" />
                <span>返回首页</span>
              </button>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-xl font-bold text-white">EDA报告生成</h1>
            </div>
            <div className="w-32" />
          </div>
        </div>
      </div>
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-6">
            <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700 overflow-hidden">
              <div className="border-b border-slate-700 px-6 py-4 bg-slate-800/30">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                    <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                  </div>
                  <h2 className="text-white font-semibold">数据上传</h2>
                </div>
              </div>
              
              <div className="p-6">
                {!data ? (
                  <div
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    onClick={() => document.getElementById('eda-file-input')?.click()}
                    className="border-2 border-dashed border-slate-600 rounded-xl p-8 text-center cursor-pointer hover:border-emerald-500 hover:bg-slate-700/30 transition-all"
                  >
                    <input
                      id="eda-file-input"
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      onChange={(e) => {
                        const files = e.target.files;
                        if (files && files.length > 0) {
                          handleFileSelect(files[0]);
                        }
                      }}
                      className="hidden"
                    />
                    <Upload className="w-12 h-12 text-slate-500 mx-auto mb-4" />
                    <p className="text-gray-400">拖拽文件到此处或点击上传</p>
                    <p className="text-gray-500 text-sm mt-1">支持 CSV、Excel 格式</p>
                  </div>
                ) : (
                  <>
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-gray-400 text-sm">文件名</span>
                        <span className="text-white font-medium">{fileName}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400 text-sm">数据统计</span>
                        <span className="text-white font-medium">
                          {csvData?.rows.length || 0} 行, {csvData?.headers.length || 0} 列
                        </span>
                      </div>
                    </div>
                    
                    <div className="bg-slate-900/50 rounded-xl overflow-hidden max-h-64 overflow-y-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-slate-700/50">
                            {csvData?.headers.map((header, idx) => (
                              <th key={idx} className="px-4 py-2 text-left text-gray-300 text-sm font-medium whitespace-nowrap">
                                {header}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {csvData?.rows.slice(0, 10).map((row, rowIdx) => (
                            <tr key={rowIdx} className="border-t border-slate-700/50">
                              {row.map((cell, cellIdx) => (
                                <td key={cellIdx} className="px-4 py-2 text-gray-400 text-sm whitespace-nowrap">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    
                    {csvData && csvData.rows.length > 10 && (
                      <p className="text-gray-500 text-sm text-center mt-2">
                        仅显示前10行，共 {csvData.rows.length} 行数据
                      </p>
                    )}
                  </>
                )}
                
                {data && (
                  <div className="mt-6">
                    <button
                      onClick={handleGenerateReport}
                      disabled={isGenerating}
                      className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-700 hover:to-teal-600 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold px-6 py-3 rounded-xl transition-all flex items-center justify-center gap-2"
                    >
                      {isGenerating ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          生成报告中...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-5 h-5" />
                          生成EDA报告
                        </>
                      )}
                    </button>
                  </div>
                )}
                
                {error && (
                  <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
                    {error}
                  </div>
                )}
              </div>
            </div>
            
            {report && (
              <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700 overflow-hidden">
                <div className="border-b border-slate-700 px-6 py-4 bg-slate-800/30 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                      <FileText className="w-4 h-4 text-blue-400" />
                    </div>
                    <h2 className="text-white font-semibold">分析报告</h2>
                  </div>
                  <button
                    onClick={handleDownloadReport}
                    className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors text-sm"
                  >
                    <Download className="w-4 h-4" />
                    下载报告
                  </button>
                </div>
                
                <div className="p-6 max-h-96 overflow-y-auto bg-slate-900/50 report-content">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeHighlight]}
                    components={{
                      h1: ({ children }) => <h1 className="text-2xl font-bold text-white mb-4 mt-6">{children}</h1>,
                      h2: ({ children }) => <h2 className="text-xl font-semibold text-white mb-3 mt-5">{children}</h2>,
                      h3: ({ children }) => <h3 className="text-lg font-semibold text-cyan-400 mb-2 mt-4">{children}</h3>,
                      h4: ({ children }) => <h4 className="text-base font-semibold text-blue-400 mb-2 mt-3">{children}</h4>,
                      p: ({ children }) => <p className="text-gray-300 mb-3 leading-relaxed">{children}</p>,
                      ul: ({ children }) => <ul className="list-disc list-inside text-gray-300 mb-3 space-y-1">{children}</ul>,
                      ol: ({ children }) => <ol className="list-decimal list-inside text-gray-300 mb-3 space-y-1">{children}</ol>,
                      li: ({ children }) => <li className="text-gray-300">{children}</li>,
                      table: ({ children }) => <div className="overflow-x-auto mb-4"><table className="w-full text-sm">{children}</table></div>,
                      th: ({ children }) => <th className="bg-slate-700 px-3 py-2 text-left text-white font-medium border border-slate-600">{children}</th>,
                      td: ({ children }) => <td className="px-3 py-2 text-gray-300 border border-slate-600">{children}</td>,
                      strong: ({ children }) => <strong className="text-white font-semibold">{children}</strong>,
                      em: ({ children }) => <em className="text-gray-300 italic">{children}</em>,
                      code: ({ className, children }) => (
                        <code className={`${className || ''} bg-slate-700 px-2 py-1 rounded text-cyan-400 text-sm`}>{children}</code>
                      ),
                      blockquote: ({ children }) => <blockquote className="border-l-4 border-cyan-500 pl-4 italic text-gray-400 mb-3">{children}</blockquote>,
                      hr: () => <hr className="border-slate-600 my-4" />,
                    }}
                  >
                    {report.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\\"/g, '"')}
                  </ReactMarkdown>
                </div>
              </div>
            )}
          </div>
          
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-2xl border border-slate-700 overflow-hidden h-fit lg:h-screen sticky top-8">
            <div className="border-b border-slate-700 px-6 py-4 bg-slate-800/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center">
                  <Bot className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-white font-semibold">AI助手</h2>
                  <p className="text-gray-400 text-sm">关于数据分析的任何问题</p>
                </div>
              </div>
            </div>
            
            <div className="h-[calc(100vh-200px)] lg:h-[calc(100vh-120px)] overflow-y-auto p-4 space-y-4">
              {chatMessages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-500">
                  <Bot className="w-12 h-12 mb-4 opacity-50" />
                  <p>我是您的数据分析助手</p>
                  <p className="text-sm mt-1">有任何问题随时问我</p>
                </div>
              ) : (
                chatMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex-shrink-0 flex items-center justify-center ${
                        message.role === 'user'
                          ? 'bg-blue-600'
                          : 'bg-gradient-to-br from-blue-500 to-cyan-500'
                      }`}
                    >
                      {message.role === 'user' ? (
                        <span className="text-white text-xs">我</span>
                      ) : (
                        <Bot className="w-4 h-4 text-white" />
                      )}
                    </div>
                    <div
                      className={`max-w-[80%] px-4 py-3 rounded-2xl ${
                        message.role === 'user'
                          ? 'bg-blue-600 text-white rounded-tr-md'
                          : 'bg-slate-700 text-gray-100 rounded-tl-md'
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            <div className="border-t border-slate-700 px-4 py-4 bg-slate-800/30">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="输入您的问题..."
                  className="flex-1 bg-slate-700 border border-slate-600 rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim() || isSending}
                  className="bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-700 hover:to-cyan-600 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-3 rounded-xl transition-all flex items-center gap-2"
                >
                  {isSending ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
