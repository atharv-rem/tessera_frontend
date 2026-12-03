import { createLlmsTxtHandler } from "@dualmark/nextjs";
import { llmsTxt } from "@/lib/markdown-twins";

const handler = createLlmsTxtHandler(llmsTxt());

export const GET = handler.GET;
