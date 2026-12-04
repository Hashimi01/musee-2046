// État partagé du site (réservations, journal des appels MCP en direct) : porté de vallomar/api/site.ts.
import { handleSiteRequest } from "@/server/http/siteApi";


const handle = (request: Request) => handleSiteRequest(request);
export { handle as GET, handle as POST };
