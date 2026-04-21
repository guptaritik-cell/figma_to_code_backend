import asyncio
import json
import os
import httpx
from typing import Any, List, Optional
from mcp.server.fastmcp import FastMCP
import google.generativeai as genai

# MCP Server definition
mcp = FastMCP("Figma2Kotlin")

# Figma API Base URL
FIGMA_API_URL = "https://api.figma.com/v1"

@mcp.tool()
async def fetch_figma_file(file_key: str, access_token: str) -> str:
    """
    Fetch the full JSON structure of a Figma file.
    :param file_key: The ID of the Figma file.
    :param access_token: A Figma Personal Access Token.
    """
    async with httpx.AsyncClient() as client:
        headers = {"X-Figma-Token": access_token}
        response = await client.get(f"{FIGMA_API_URL}/files/{file_key}", headers=headers)
        response.raise_for_status()
        # Return truncated JSON or summary if too large for LLM context
        data = response.json()
        return json.dumps(data, indent=2)[:30000] # Truncated for token limits

@mcp.tool()
async def fetch_figma_node_details(file_key: str, node_ids: List[str], access_token: str) -> str:
    """
    Fetch detailed properties of specific nodes within a Figma file.
    :param file_key: The ID of the Figma file.
    :param node_ids: A list of Figma Node IDs.
    :param access_token: A Figma Personal Access Token.
    """
    async with httpx.AsyncClient() as client:
        headers = {"X-Figma-Token": access_token}
        params = {"ids": ",".join(node_ids)}
        response = await client.get(f"{FIGMA_API_URL}/files/{file_key}/nodes", headers=headers, params=params)
        response.raise_for_status()
        return json.dumps(response.json(), indent=2)

@mcp.tool()
async def fetch_figma_images(file_key: str, node_ids: List[str], access_token: str) -> str:
    """
    Fetch image URLs for specific Figma nodes (e.g., icons, photos).
    """
    async with httpx.AsyncClient() as client:
        headers = {"X-Figma-Token": access_token}
        params = {"ids": ",".join(node_ids), "format": "png"}
        response = await client.get(f"{FIGMA_API_URL}/images/{file_key}", headers=headers, params=params)
        response.raise_for_status()
        return json.dumps(response.json(), indent=2)

@mcp.tool()
async def generate_kotlin_compose(component_json: str, system_context: str = "") -> str:
    """
    Generate Jetpack Compose code from Figma Node JSON.
    """
    # Note: genai.configure(api_key=os.getenv("GEMINI_API_KEY")) would be needed in production
    model = genai.GenerativeModel("gemini-1.5-pro")
    prompt = f"""
    Act as a Senior Android Engineer.
    Convert the following Figma Node data into a production-ready Jetpack Compose component.
    Use Material 3.
    
    Context: {system_context}
    Node Data: {component_json}
    
    Return ONLY the Kotlin code.
    """
    response = model.generate_content(prompt)
    return response.text

if __name__ == "__main__":
    mcp.run()
