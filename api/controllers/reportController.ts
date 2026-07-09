import { Request, Response } from 'express';
import { generateReport } from '../services/reportService';

export async function generateReportHandler(req: Request, res: Response) {
  try {
    const { data, fileName } = req.body;
    
    if (!data || !fileName) {
      return res.status(400).json({
        success: false,
        error: '缺少必要参数',
      });
    }
    
    const report = await generateReport(data, fileName);
    
    res.json({
      success: true,
      report,
    });
  } catch (error) {
    console.error('Error generating report:', error);
    res.status(500).json({
      success: false,
      error: '生成报告失败，请重试',
    });
  }
}
