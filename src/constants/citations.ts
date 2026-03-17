/**
 * Regex patterns for parsing citation markup in agent messages.
 * [Source: filename] or [Source: filename](url)
 */

export const CITATION_PATTERN = /(\[Source:\s*[^\]]+\](?:\([^)]+\))?)/g;
export const CITATION_WITH_LINK = /^\[Source:\s*([^\]]+)\]\(([^)]+)\)$/;
export const CITATION_NO_LINK = /^\[Source:\s*([^\]]+)\]$/;
