/**
 * /dashboard/search.json: what the command palette searches. Prerendered at
 * build time (it reads no request data) and fetched by the palette only when
 * it is about to open, so the ~20 KB index is not inlined in every page.
 */
import { searchIndex } from "../_lib/search-index";

export function GET() {
  return Response.json(searchIndex().items);
}
