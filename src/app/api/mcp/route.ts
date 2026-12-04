// Serveur MCP du Musée 2046 en Streamable HTTP : POST /api/mcp (porté de vallomar/api/mcp.ts).
import { handleMcpRequest } from "@/server/http/mcpHttp";


const handle = (request: Request) => handleMcpRequest(request);
export { handle as GET, handle as POST, handle as DELETE, handle as OPTIONS };
