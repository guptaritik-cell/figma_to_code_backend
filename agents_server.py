import os
import json
import asyncio
from typing import List, Optional
import google.generativeai as genai
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

# Configure Gemini
# In a local environment, you would use: genai.configure(api_key=os.environ["GEMINI_API_KEY"])
# Note: This file is a Python reference for your backend agents.

app = FastAPI(title="Figma2Kotlin AI Backend")

class FigmaInput(BaseModel):
    figma_json: dict

class NodeInput(BaseModel):
    node_json: dict

class KotlinInput(BaseModel):
    component_details: str
    context: Optional[str] = None

class AgentOrchestrator:
    def __init__(self):
        self.model_flash = genai.GenerativeModel("gemini-1.5-flash")
        self.model_pro = genai.GenerativeModel("gemini-1.5-pro")

    async def agent_1_structure(self, figma_json: dict):
        """
        Agent 1: Structure Parser
        Role: Identify UI components within the Figma tree.
        """
        prompt = f"""
        You are Agent 1: Structure Parser for a Figma-to-Kotlin tool.
        Analyze the provided Figma JSON structure.
        Identify the main visual components that should be generated as separate Kotlin functions.
        Return a JSON list of component summaries, including their Node ID and Name.

        Figma JSON:
        {json.dumps(figma_json)[:50000]}
        """
        # Using a sync method for demo; in production use async-capable wrappers or threads
        response = self.model_flash.generate_content(
            prompt,
            generation_config=genai.GenerationConfig(response_mime_type="application/json")
        )
        return json.loads(response.text)

    async def agent_2_details(self, node_json: dict):
        """
        Agent 2: Detail Fetcher
        Role: Extract deep styles and properties of a specific node.
        """
        prompt = f"""
        You are Agent 2: Detail Fetcher.
        Analyze this specific Figma Node properties (styles, dimensions, typography, colors).
        Provide a concise technical summary in a format optimized for a Kotlin developer.

        Node JSON:
        {json.dumps(node_json)}
        """
        response = self.model_flash.generate_content(prompt)
        return response.text

    async def agent_3_kotlin(self, component_details: str, context: str = ""):
        """
        Agent 3: Kotlin Expert
        Role: Write high-quality Jetpack Compose code.
        """
        prompt = f"""
        You are Agent 3: Kotlin Expert.
        Using the following component analysis, write clean, production-ready Kotlin code using Jetpack Compose.
         Follow best practices for modern Android development (Material 3).

        Component Analysis:
        {component_details}

        Context:
        {context}

        Generate ONLY the Kotlin code block.
        """
        response = self.model_pro.generate_content(prompt)
        return response.text

orchestrator = AgentOrchestrator()

@app.post("/api/python/structure")
async def get_structure(data: FigmaInput):
    try:
        return await orchestrator.agent_1_structure(data.figma_json)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/python/details")
async def get_details(data: NodeInput):
    try:
        return {"details": await orchestrator.agent_2_details(data.node_json)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/python/kotlin")
async def get_kotlin(data: KotlinInput):
    try:
        return {"code": await orchestrator.agent_3_kotlin(data.component_details, data.context)}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
