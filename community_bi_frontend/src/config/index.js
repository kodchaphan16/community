import devConfig from "./dev.js";
import prodConfig from "./prod.js";

const config = import.meta.env.PROD ? prodConfig : devConfig;

/** @returns {string} เช่น http://localhost:3001/api/products */
export function apiUrl(path = "") {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${config.apiBaseUrl}${config.apiPath}${normalized}`;
}

/** @returns {string} เช่น http://localhost:3001/uploads/image.jpg */
export function uploadUrl(filename = "") {
  if (!filename) return "";
  
  const cleanFilename = filename.replace(/^\/?uploads\//, "");
  
  const normalized = cleanFilename.startsWith("/") ? cleanFilename.slice(1) : cleanFilename;
  return `${config.apiBaseUrl}${config.uploadsPath}/${normalized}`;
}

export const { env, basePath, apiBaseUrl, apiPath, uploadsPath } = config;

export default config;
