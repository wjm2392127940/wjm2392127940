import { useState, useCallback } from 'react';
import { Upload, FileSpreadsheet, AlertCircle } from 'lucide-react';
import * as XLSX from 'xlsx';

interface UploadAreaProps {
  onFileSelect: (file: File, content: string) => void;
  error?: string;
}

export function UploadArea({ onFileSelect, error }: UploadAreaProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.match(/\.(csv|xlsx|xls)$/i)) {
      return;
    }
    
    setSelectedFile(file);
    
    try {
      const isExcel = file.name.match(/\.(xlsx|xls)$/i);
      
      if (isExcel) {
        const arrayBuffer = await file.arrayBuffer();
        const workbook = XLSX.read(arrayBuffer, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        const csvContent = XLSX.utils.sheet_to_csv(worksheet, {
          FS: ',',
          blankrows: false,
        });
        onFileSelect(file, csvContent);
      } else {
        const content = await file.text();
        onFileSelect(file, content);
      }
    } catch (err) {
      console.error('Failed to read file:', err);
    }
  }, [onFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  }, [handleFile]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  }, [handleFile]);

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => document.getElementById('file-input')?.click()}
        className={`
          relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer
          transition-all duration-300 ease-in-out
          ${isDragging 
            ? 'border-accent-500 bg-accent-50 scale-[1.02] shadow-lg shadow-accent-200' 
            : 'border-gray-300 hover:border-accent-400 hover:bg-gray-50'
          }
          ${selectedFile ? 'border-accent-500 bg-accent-50' : ''}
        `}
      >
        <input
          id="file-input"
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={handleChange}
          className="hidden"
        />
        
        <div className={`
          inline-flex items-center justify-center w-16 h-16 rounded-full mb-4
          transition-all duration-300
          ${isDragging || selectedFile ? 'bg-accent-500 text-white' : 'bg-primary-100 text-primary-600'}
        `}>
          {selectedFile ? (
            <FileSpreadsheet className="w-8 h-8" />
          ) : (
            <Upload className="w-8 h-8" />
          )}
        </div>
        
        <h3 className={`
          text-lg font-semibold mb-2
          ${isDragging || selectedFile ? 'text-accent-700' : 'text-gray-700'}
        `}>
          {selectedFile 
            ? `已选择: ${selectedFile.name}` 
            : isDragging 
              ? '释放文件以上传' 
              : '拖拽文件到此处或点击上传'
          }
        </h3>
        
        <p className="text-gray-500 text-sm">
          支持 CSV、XLSX、XLS 格式的表格文件
        </p>
        
        {isDragging && (
          <div className="absolute inset-0 bg-accent-500/10 rounded-2xl pointer-events-none" />
        )}
      </div>
      
      {error && (
        <div className="mt-4 flex items-center gap-2 text-red-600 bg-red-50 px-4 py-3 rounded-lg">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
