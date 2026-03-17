import { Citation } from "./Citation";
import { CITATION_PATTERN, CITATION_WITH_LINK, CITATION_NO_LINK } from "../../constants/citations";

interface FormattedMessageProps {
  content: string;
}

export function FormattedMessage({ content }: FormattedMessageProps) {
  const parts = content.split(CITATION_PATTERN);

  return (
    <div className="message-text">
      {parts.map((part, i) => {
        const withLink = part.match(CITATION_WITH_LINK);
        if (withLink) {
          return (
            <Citation
              key={`cite-link-${i}-${part.slice(0, 20)}`}
              filename={withLink[1].trim()}
              link={withLink[2].trim()}
            />
          );
        }
        const noLink = part.match(CITATION_NO_LINK);
        if (noLink) {
          return (
            <Citation
              key={`cite-${i}-${part.slice(0, 20)}`}
              filename={noLink[1].trim()}
            />
          );
        }
        return <span key={`text-${i}`}>{part}</span>;
      })}
    </div>
  );
}
