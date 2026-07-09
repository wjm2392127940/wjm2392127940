import { Request, Response } from 'express';

export async function chatHandler(req: Request, res: Response) {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({
        response: '请输入您的问题',
      });
    }
    
    const COZE_API_KEY = process.env.COZE_API_KEY;
    const COZE_APP_ID = process.env.COZE_APP_ID;
    
    if (!COZE_API_KEY || !COZE_APP_ID) {
      return res.json({
        response: '抱歉，服务暂时不可用',
      });
    }
    
    const response = await fetch('https://api.coze.cn/v3/chat', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${COZE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        bot_id: COZE_APP_ID,
        user_id: 'chat_user_' + Date.now(),
        stream: false,
        auto_save_history: true,
        additional_messages: [
          {
            role: 'user',
            content: message,
            content_type: 'text',
          },
        ],
      }),
    });
    
    if (!response.ok) {
      return res.json({
        response: '抱歉，我暂时无法回答这个问题',
      });
    }
    
    const result = await response.json();
    
    if (result.code === 0 && result.data && result.data.messages && result.data.messages.length > 0) {
      const lastMessage = result.data.messages[result.data.messages.length - 1];
      return res.json({
        response: lastMessage.content || '抱歉，我无法回答这个问题',
      });
    }
    
    return res.json({
      response: '抱歉，我无法回答这个问题',
    });
  } catch (error) {
    console.error('Chat error:', error);
    return res.json({
      response: '抱歉，服务暂时不可用，请稍后重试',
    });
  }
}
