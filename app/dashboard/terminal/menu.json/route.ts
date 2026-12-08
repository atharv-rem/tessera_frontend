/**
 * /dashboard/terminal/menu.json: the data for the Terminal page's Tessera menu (sample files,
 * patches, gate results; about 160 KB). Prerendered at build time (it reads no request data)
 * and fetched only when the replay starts, so it is not inlined in the page or in the
 * sidebar link's prefetch.
 */
import { menuData } from "../../_lib/tessera-menu";

export function GET() {
  return Response.json(menuData());
}
