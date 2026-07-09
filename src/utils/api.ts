export interface GenerateReportResponse {
  success: boolean;
  report?: string;
  error?: string;
}

export async function generateReport(data: string, fileName: string): Promise<GenerateReportResponse> {
  try {
    const response = await fetch('/coze-api/generate-report', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ data, fileName }),
    });
    
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error generating report:', error);
    return {
      success: false,
      error: '网络错误，请检查连接后重试',
    };
  }
}

export interface ChatResponse {
  response: string;
}

export async function chat(message: string, history?: Array<{ role: string; content: string }>): Promise<ChatResponse> {
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message, history }),
    });
    
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error chatting:', error);
    return {
      response: '网络错误，请检查连接后重试',
    };
  }
}

export async function edaChat(
  message: string,
  history?: Array<{ role: string; content: string }>,
  data?: string,
  report?: string
): Promise<ChatResponse> {
  try {
    const response = await fetch('/api/eda-chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message, history, data, report }),
    });
    
    if (!response.ok) {
      throw new Error('Network response was not ok');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error EDA chatting:', error);
    return {
      response: '网络错误，请检查连接后重试',
    };
  }
}
