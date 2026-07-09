export async function generateReport(data: string, fileName: string): Promise<string> {
  const COZE_API_KEY = process.env.COZE_API_KEY;
  const COZE_APP_ID = process.env.COZE_APP_ID;
  const COZE_WORKFLOW_ID = process.env.COZE_WORKFLOW_ID;
  
  if (!COZE_API_KEY || !COZE_APP_ID || !COZE_WORKFLOW_ID) {
    throw new Error('Coze API配置未设置');
  }
  
  const csvFileName = fileName.replace(/\.(xlsx|xls)$/i, '.csv');
  const blob = new Blob([data], { type: 'text/csv' });
  const file = new File([blob], csvFileName, { type: 'text/csv' });
  
  const formData = new FormData();
  formData.append('file', file);
  formData.append('purpose', 'upload');
  
  const uploadResponse = await fetch('https://api.coze.cn/v1/files/upload', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${COZE_API_KEY}`,
    },
    body: formData,
  });
  
  if (!uploadResponse.ok) {
    const errorData = await uploadResponse.json().catch(() => ({}));
    throw new Error(errorData.msg || '文件上传失败');
  }
  
  const uploadResult = await uploadResponse.json();
  console.log('Upload result:', uploadResult);
  
  if (uploadResult.code !== 0 || !uploadResult.data || !uploadResult.data.id) {
    throw new Error('文件上传失败: ' + (uploadResult.msg || '未知错误'));
  }
  
  const fileId = uploadResult.data.id;
  
  const response = await fetch('https://api.coze.cn/v1/workflow/stream_run', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${COZE_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      workflow_id: COZE_WORKFLOW_ID,
      app_id: COZE_APP_ID,
      parameters: {
        data_file: `{"file_id":"${fileId}"}`,
      },
    }),
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.msg || 'Coze API调用失败');
  }
  
  const reader = response.body?.getReader();
  if (!reader) {
    throw new Error('无法读取响应流');
  }
  
  const decoder = new TextDecoder('utf-8');
  let fullContent = '';
  
  while (true) {
    const { done, value } = await reader.read();
    
    if (done) {
      break;
    }
    
    const chunk = decoder.decode(value);
    console.log('SSE chunk:', chunk);
    
    const lines = chunk.split('\n');
    
    for (const line of lines) {
      if (line.startsWith('event: ')) {
        const event = line.replace('event: ', '');
        
        const nextLineIndex = lines.indexOf(line) + 1;
        if (nextLineIndex < lines.length && lines[nextLineIndex].startsWith('data: ')) {
          const dataLine = lines[nextLineIndex].replace('data: ', '');
          
          if (event === 'Message') {
            try {
              const parsedData = JSON.parse(dataLine);
              console.log('Message event data:', parsedData);
              if (parsedData.content) {
                fullContent += parsedData.content;
              }
            } catch {
              fullContent += dataLine;
            }
          } else if (event === 'Error') {
            try {
              const parsedData = JSON.parse(dataLine);
              console.log('Error event data:', parsedData);
              throw new Error(parsedData.error_message || parsedData.msg || '工作流执行失败');
            } catch {
              throw new Error('工作流执行失败: ' + dataLine);
            }
          } else if (event === 'Done') {
            console.log('Done event');
            break;
          }
        }
      }
    }
  }
  
  if (!fullContent) {
    throw new Error('工作流未返回任何内容');
  }
  
  try {
    const parsedOutput = JSON.parse(fullContent);
    if (parsedOutput.EDA) {
      return typeof parsedOutput.EDA === 'string' ? parsedOutput.EDA : JSON.stringify(parsedOutput.EDA, null, 2);
    }
    if (parsedOutput.output) {
      return typeof parsedOutput.output === 'string' ? parsedOutput.output : JSON.stringify(parsedOutput.output, null, 2);
    }
    return JSON.stringify(parsedOutput, null, 2);
  } catch {
    return fullContent;
  }
}
