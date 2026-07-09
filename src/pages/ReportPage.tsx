import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ReportViewer } from '../components/ReportViewer';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { useReportStore } from '../store/reportStore';

export function ReportPage() {
  const navigate = useNavigate();
  const reportData = useReportStore((state) => state.reportData);
  
  useEffect(() => {
    if (!reportData.report) {
      navigate('/');
    }
  }, [reportData.report, navigate]);
  
  if (!reportData.report) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <LoadingSpinner message="正在加载报告..." />
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ReportViewer 
          report={reportData.report} 
          fileName={reportData.fileName} 
        />
      </div>
    </div>
  );
}
