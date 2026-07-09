import os
from typing import List, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
from langchain_core.messages import HumanMessage, SystemMessage, AIMessage

load_dotenv()

app = FastAPI(title="EDA AI Assistant", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY")
DEEPSEEK_MODEL = os.getenv("DEEPSEEK_MODEL", "deepseek-chat")

chat_model = ChatOpenAI(
    model_name=DEEPSEEK_MODEL,
    api_key=DEEPSEEK_API_KEY,
    base_url="https://api.deepseek.com/v1",
    temperature=0.7,
)

class ChatRequest(BaseModel):
    message: str
    history: Optional[List[dict]] = None

class EDAChatRequest(BaseModel):
    message: str
    history: Optional[List[dict]] = None
    data: Optional[str] = None
    report: Optional[str] = None

class ChatResponse(BaseModel):
    response: str

@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    try:
        messages = []
        
        system_prompt = SystemMessage(content="""
你是一位专业的数据分析助手，擅长解答用户关于数据分析、统计、机器学习等方面的问题。
你的回答应该清晰、准确、易懂。如果用户的问题不在数据分析领域，你可以礼貌地回答相关内容。

请按照以下原则回答：
1. 回答要简洁明了，避免过于冗长
2. 使用中文回答
3. 如果涉及技术概念，适当解释
4. 对于不确定的问题，诚实说明
""")
        messages.append(system_prompt)
        
        if request.history:
            for msg in request.history:
                if msg["role"] == "user":
                    messages.append(HumanMessage(content=msg["content"]))
                elif msg["role"] == "assistant":
                    messages.append(AIMessage(content=msg["content"]))
        
        messages.append(HumanMessage(content=request.message))
        
        response = chat_model.invoke(messages)
        
        return ChatResponse(response=response.content)
    
    except Exception as e:
        print(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/eda-chat", response_model=ChatResponse)
async def eda_chat(request: EDAChatRequest):
    try:
        messages = []
        
        data_content = request.data or "无数据"
        report_content = request.report or "无报告"
        
        system_prompt_content = f"""
你是一位专业的数据分析专家，擅长探索性数据分析（EDA）。用户已经上传了数据并生成了EDA报告，请根据数据和报告内容帮助用户解答问题。

请按照以下原则回答：
1. 优先参考用户提供的数据和报告内容
2. 如果问题涉及数据细节，查看数据内容进行回答
3. 如果问题涉及分析结论，参考报告内容
4. 回答要专业、准确、有深度
5. 使用中文回答
6. 适当使用Markdown格式增强可读性

用户上传的数据（CSV格式）：
{data_content}

EDA分析报告：
{report_content}

请基于以上信息回答用户的问题。如果用户的问题与数据或报告无关，你可以通用回答。
"""
        
        system_prompt = SystemMessage(content=system_prompt_content)
        messages.append(system_prompt)
        
        if request.history:
            for msg in request.history:
                if msg["role"] == "user":
                    messages.append(HumanMessage(content=msg["content"]))
                elif msg["role"] == "assistant":
                    messages.append(AIMessage(content=msg["content"]))
        
        messages.append(HumanMessage(content=request.message))
        
        response = chat_model.invoke(messages)
        
        return ChatResponse(response=response.content)
    
    except Exception as e:
        print(f"EDA Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8000))
    uvicorn.run(app, host="0.0.0.0", port=port)
