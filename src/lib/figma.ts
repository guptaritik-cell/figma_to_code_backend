import axios from "axios";

export interface FigmaNode {
  id: string;
  name: string;
  type: string;
  children?: FigmaNode[];
  [key: string]: any;
}

export interface FigmaFile {
  name: string;
  lastModified: string;
  thumbnailUrl: string;
  document: FigmaNode;
}

export const fetchFigmaFile = async (fileKey: string, accessToken: string): Promise<FigmaFile> => {
  const response = await axios.post("/api/figma/file", { fileKey, accessToken });
  return response.data;
};

export const fetchFigmaNodes = async (fileKey: string, nodeIds: string[], accessToken: string) => {
  const response = await axios.post("/api/figma/nodes", { fileKey, nodeIds, accessToken });
  return response.data;
};

export const fetchFigmaImages = async (fileKey: string, ids: string, accessToken: string) => {
  const response = await axios.post("/api/figma/images", { fileKey, ids, accessToken });
  return response.data;
};

export const extractFileKey = (url: string): string | null => {
  const match = url.match(/file\/([a-zA-Z0-9]+)/);
  return match ? match[1] : null;
};
